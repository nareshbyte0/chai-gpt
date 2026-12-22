import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";
import { buildBotSystemPrompt, normalizeBotPreferences, outputTokenLimits } from "@/lib/bot-preferences";
import { CODING_SCOPE_REFUSAL, isCodingQuestion } from "@/lib/coding-scope";
import { chatEventResponse, type ChatEvent } from "@/lib/chat-stream";
import { availableModels } from "@/lib/available-models";
import { recentChatContext } from "@/lib/chat-context";
import { aiBusyResponse, aiCapacity } from "@/lib/ai-capacity";

type ChatMessage = {
    role: "user" | "assistant" | "system";
    content: string;
};

export async function POST(request: Request) {
    let release: (() => void) | undefined;
    try {
        const { userId } = await auth();
        if (!userId) {
            return new Response("Unauthorized", { status: 401 });
        }

        const body = await request.json();
        const { conversationId, messages, preferences: rawPreferences, regenerate, model: requestedModel, projectContext } = body as {
            conversationId: string;
            messages: ChatMessage[];
            preferences?: unknown;
            regenerate?: boolean;
            model?: string;
            projectContext?: string;
        };
        if (!conversationId || !Array.isArray(messages)) {
            return new Response("Bad Request", { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { clerkId: userId } });
        if (!user) {
            return new Response("User not found", { status: 404 });
        }
        const conversation = await prisma.conversation.findFirst({
            where: { id: conversationId, userId: user.id },
        });
        if (!conversation) {
            return new Response("Conversation not found", { status: 404 });
        }

        if (!process.env.OPENAI_API_KEY) {
            return new Response("Chat provider is not configured", { status: 503 });
        }

        const lastMessage = messages[messages.length - 1];
        if (lastMessage?.role !== "user" || typeof lastMessage.content !== "string" || !lastMessage.content.trim()) {
            return new Response("A user message is required", { status: 400 });
        }

        const models = availableModels();
        const model = requestedModel && models.includes(requestedModel) ? requestedModel : models[0];
        const cancellation = new AbortController();
        const signal = AbortSignal.any([request.signal, cancellation.signal]);
        const slot = await aiCapacity.acquire(signal);
        if (!slot) return aiBusyResponse();
        release = slot;
        const context = recentChatContext(messages);
        const codingQuestion = await isCodingQuestion(model, context, signal);
        let previousAssistantId: string | undefined;
        if (regenerate) {
            const recent = await prisma.message.findMany({
                where: { conversationId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 2,
            });
            if (recent[0]?.role !== "assistant" || recent[1]?.role !== "user" || recent[1].content !== lastMessage.content) {
                release();
                return new Response("The last reply cannot be regenerated", { status: 409 });
            }
            previousAssistantId = recent[0].id;
        } else {
            await prisma.message.create({ data: { conversationId, role: "user", content: lastMessage.content } });
        }
        async function saveAssistant(content: string) {
            if (previousAssistantId) {
                await prisma.message.update({ where: { id: previousAssistantId }, data: { content } });
            } else {
                await prisma.message.create({ data: { conversationId, role: "assistant", content } });
            }
            await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
        }
        if (!codingQuestion) {
            await saveAssistant(CODING_SCOPE_REFUSAL);
            release();
            return chatEventResponse((async function* (): AsyncGenerator<ChatEvent> {
                yield { type: "text", text: CODING_SCOPE_REFUSAL };
            })());
        }

        const preferences = normalizeBotPreferences(rawPreferences);
        const result = streamText({
            model: openai(model),
            system: buildBotSystemPrompt(preferences) + (typeof projectContext === "string" && projectContext.trim()
                ? "\nProject background from the user (follow the scope above):\n" + projectContext.slice(0, 4000) : ""),
            messages: context.map((m) => ({ role: m.role, content: m.content })),
            maxOutputTokens: outputTokenLimits[preferences.length],
            ...(model.startsWith("gpt-6-") ? { providerOptions: { openai: { reasoningEffort: "none" } } } : {}),
            abortSignal: signal,
            async onFinish({ text }) {
                if (!text) return;
                await saveAssistant(text);
            },
        });
        const finish = release;
        return chatEventResponse((async function* (): AsyncGenerator<ChatEvent> {
            try {
                for await (const text of result.textStream) yield { type: "text", text };
                const usage = await result.totalUsage;
                yield { type: "usage", usage: { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens } };
            } finally { finish(); }
        })(), () => { cancellation.abort(); finish(); });
    } catch (err) {
        release?.();
        console.error("[API/chat] error:", err);
        return new Response("Internal Server Error", { status: 500 });
    }
}
