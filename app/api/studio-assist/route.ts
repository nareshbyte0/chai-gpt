import { auth } from "@clerk/nextjs/server";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { availableModels } from "@/lib/available-models";
import { parseFlowSteps } from "@/lib/studio-assist";
import { aiBusyResponse, aiCapacity } from "@/lib/ai-capacity";

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) return Response.json({ error: "Sign in to use AI tools." }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (!body || !["docs", "flow"].includes(body.kind) || typeof body.source !== "string" ||
        !body.source.trim() || body.source.length > 12000) {
        return Response.json({ error: "Provide code up to 12,000 characters." }, { status: 400 });
    }
    if (!process.env.OPENAI_API_KEY) return Response.json({ error: "The AI provider is not configured." }, { status: 503 });
    const release = await aiCapacity.acquire(request.signal);
    if (!release) return aiBusyResponse();
    try {
        const models = availableModels();
        const model = models.includes(body.model) ? body.model : models[0];
        const result = await generateText({
            model: openai(model),
            system: body.kind === "docs"
                ? "Write clear Markdown documentation for the supplied code. Include purpose, inputs, outputs, and a usage example where applicable."
                : 'Describe the supplied algorithm as an ordered flowchart. Return only a JSON array of short step strings, at most 30 steps. Include decisions where relevant.',
            prompt: body.source,
            maxOutputTokens: 1500,
            ...(model.startsWith("gpt-6-") ? { providerOptions: { openai: { reasoningEffort: "none" } } } : {}),
            abortSignal: request.signal,
        });
        return Response.json({ ...(body.kind === "flow" ? { steps: parseFlowSteps(result.text) } : { text: result.text }),
            usage: { input: result.totalUsage.inputTokens, output: result.totalUsage.outputTokens } });
    } catch {
        return Response.json({ error: "The AI tool could not finish. Please try again." }, { status: 502 });
    } finally { release(); }
}
