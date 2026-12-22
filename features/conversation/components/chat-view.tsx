"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageList } from "./message-list";
import { ChatInput } from "./chat-input";
import { ChaiMark } from "./chai-brand";
import { getEarlierMessages, updateConversationTitle } from "@/features/conversation/actions/conversation-action";
import { readBotPreferences } from "@/lib/bot-preferences";
import type { ChatEvent, ResponseUsage } from "@/lib/chat-stream";
import { projectContext, readWorkspace } from "@/lib/workspace-preferences";
import { ProjectAssignment } from "./workspace-settings";
import { Download, MessageSquare } from "lucide-react";
import { recordActivity } from "@/lib/studio-store";
import { recentChatContext } from "@/lib/chat-context";

type Message = {
    id: string;
    role: string;
    content: string;
    createdAt: Date;
    usage?: ResponseUsage;
};

type Props = {
    conversationId: string;
    initialMessages: Message[];
    conversationTitle: string;
    hasEarlier: boolean;
};

export function ChatView({ conversationId, initialMessages, conversationTitle, hasEarlier: initialHasEarlier }: Props) {
    const router = useRouter();
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [streamingContent, setStreamingContent] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [hasEarlier, setHasEarlier] = useState(initialHasEarlier);
    const [loadingEarlier, setLoadingEarlier] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const startedRef = useRef(false);

    const handleSend = useCallback(
        async (content: string, regenerate = false) => {
            if (isLoading) return;

            const userMessage: Message = {
                id: crypto.randomUUID(),
                role: "user",
                content,
                createdAt: new Date(),
            };

            const previousMessages = messages;
            const requestMessages = regenerate ? messages.slice(0, -1) : [...messages, userMessage];
            setMessages(requestMessages);
            setIsLoading(true);
            setError(null);
            setStreamingContent("");

            const controller = new AbortController();
            abortRef.current = controller;
            let frame: number | undefined;

            try {
                const res = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        conversationId,
                        regenerate,
                        model: readWorkspace().model,
                        projectContext: projectContext(conversationId),
                        preferences: readBotPreferences(),
                        messages: recentChatContext(requestMessages).map((m) => ({
                                role: m.role,
                                content: m.content,
                            })),
                    }),
                    signal: controller.signal,
                });

                if (!res.ok || !res.body) {
                    throw new Error(res.status === 429 ? "AI is busy. Please try again shortly." : res.status === 503
                        ? "Chat is not configured. Please contact the app owner."
                        : "Could not get a reply. Please try again.");
                }

                const reader = res.body.getReader();
                const decoder = new TextDecoder();
                let accumulated = "";
                let pending = "";
                let usage: ResponseUsage | undefined;

                function consumeLine(line: string) {
                    if (!line.trim()) return;
                    const event = JSON.parse(line) as ChatEvent;
                    if (event.type === "text") accumulated += event.text;
                    if (event.type === "usage") usage = event.usage;
                }

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    pending += decoder.decode(value, { stream: true });
                    const lines = pending.split("\n");
                    pending = lines.pop() || "";
                    lines.forEach(consumeLine);
                    if (frame === undefined) {
                        frame = requestAnimationFrame(() => { frame = undefined; setStreamingContent(accumulated); });
                    }
                }
                pending += decoder.decode();
                consumeLine(pending);
                if (!accumulated.trim()) {
                    throw new Error("The chat provider returned an empty reply");
                }

                // Add final assistant message to list
                const assistantMessage: Message = {
                    id: crypto.randomUUID(),
                    role: "assistant",
                    content: accumulated,
                    createdAt: new Date(),
                    usage,
                };
                setMessages((prev) => [...prev, assistantMessage]);
                try { recordActivity("Chat reply", usage?.inputTokens, usage?.outputTokens); } catch { /* Chat remains available if browser storage is full. */ }
                setStreamingContent("");

                // Auto-title: if first user message and title is still default
                if (
                    !regenerate && initialMessages.length === 0 &&
                    conversationTitle === "New chat"
                ) {
                    const title = content.slice(0, 50);
                    void updateConversationTitle(conversationId, title).then(() => router.refresh()).catch(() => {});
                }
            } catch (err) {
                if (regenerate) setMessages(previousMessages);
                if ((err as Error).name !== "AbortError") {
                    console.error("Chat error:", err);
                    setError(err instanceof Error && (err.message.startsWith("Chat is not configured") || err.message.startsWith("AI is busy"))
                        ? err.message
                        : "Could not get a reply. Please try again.");
                }
            } finally {
                if (frame !== undefined) cancelAnimationFrame(frame);
                setIsLoading(false);
                setStreamingContent("");
                abortRef.current = null;
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [conversationId, isLoading, messages]
    );

    useEffect(() => {
        let cancelled = false;
        queueMicrotask(() => {
            if (cancelled || startedRef.current) return;
            startedRef.current = true;
            const key = `chaigpt:pending:${conversationId}`;
            const prompt = sessionStorage.getItem(key);
            if (prompt) {
                sessionStorage.removeItem(key);
                void handleSend(prompt);
            }
        });
        return () => { cancelled = true; };
    }, [conversationId, handleSend]);

    function handleStop() {
        abortRef.current?.abort();
    }

    async function loadEarlier() {
        const cursor = messages[0]?.id;
        if (!cursor || loadingEarlier) return;
        setLoadingEarlier(true);
        try {
            const page = await getEarlierMessages(conversationId, cursor);
            setMessages((current) => {
                const ids = new Set(current.map((message) => message.id));
                return [...page.items.filter((message) => !ids.has(message.id)), ...current];
            });
            setHasEarlier(page.hasMore);
        } catch { setError("Could not load earlier messages."); }
        finally { setLoadingEarlier(false); }
    }

    function exportChat() {
        const markdown = "# " + conversationTitle + "\n\n" + messages.map((message) =>
            "## " + (message.role === "user" ? "You" : "ChaiGPT") + "\n\n" + message.content).join("\n\n");
        const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = (conversationTitle.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 70) || "chat") + ".md";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const handleRegenerate = useCallback(() => {
        const previousUser = messages.at(-2);
        if (!isLoading && messages.at(-1)?.role === "assistant" && previousUser?.role === "user") {
            void handleSend(previousUser.content, true);
        }
    }, [messages, isLoading, handleSend]);

    return (
        <div className="flex flex-1 flex-col overflow-hidden">
            {/* Header */}
            <div className="workspace-topbar">
                <div className="flex min-w-0 items-center gap-2.5"><MessageSquare className="size-4 shrink-0 text-muted-foreground" /><h2 className="truncate text-sm font-semibold">{conversationTitle}</h2></div>
                <div className="flex shrink-0 items-center gap-2">
                <ProjectAssignment conversationId={conversationId} />
                <button type="button" aria-label="Export chat as Markdown" title="Export chat as Markdown" onClick={exportChat} className="rounded-lg border p-2 text-muted-foreground hover:bg-accent"><Download className="size-4" /></button>
                <span className="hidden shrink-0 items-center gap-2 rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground sm:flex">
                    <ChaiMark className="size-5 rounded-full [&_svg]:size-3" /> ChaiGPT
                </span>
                </div>
            </div>

            <MessageList
                messages={messages}
                isLoading={isLoading}
                streamingContent={streamingContent}
                onRegenerate={handleRegenerate}
                hasEarlier={hasEarlier}
                loadingEarlier={loadingEarlier}
                onLoadEarlier={() => void loadEarlier()}
            />
            {error && <p role="alert" className="px-6 py-2 text-sm text-destructive">{error}</p>}
            <ChatInput
                onSend={handleSend}
                isLoading={isLoading}
                onStop={handleStop}
            />
        </div>
    );
}

