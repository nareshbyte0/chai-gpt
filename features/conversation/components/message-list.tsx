"use client";

import { isValidElement, memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, Check, Copy, GitCompareArrows, Play, RotateCw, Sparkles, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChaiMark } from "./chai-brand";
import { saveSnippet } from "@/lib/saved-snippets";
import type { ResponseUsage } from "@/lib/chat-stream";
import { readBotPreferences, saveBotPreferences } from "@/lib/bot-preferences";

type Message = { id: string; role: string; content: string; usage?: ResponseUsage };

export function MessageList({ messages, isLoading, streamingContent, onRegenerate, hasEarlier, loadingEarlier, onLoadEarlier }: {
    messages: Message[];
    isLoading?: boolean;
    streamingContent?: string;
    onRegenerate?: () => void;
    hasEarlier?: boolean;
    loadingEarlier?: boolean;
    onLoadEarlier?: () => void;
}) {
    const bottomRef = useRef<HTMLDivElement>(null);
    const followRef = useRef(true);
    const lastIdRef = useRef<string | undefined>(undefined);
    const lastId = messages.at(-1)?.id;
    useEffect(() => {
        if (lastId !== lastIdRef.current || followRef.current) {
            bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
        }
        lastIdRef.current = lastId;
    }, [lastId, streamingContent]);

    return (
        <div onScroll={(event) => {
            const el = event.currentTarget;
            followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        }} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-6 md:py-8">
            <div className="mx-auto flex max-w-3xl flex-col gap-6">
                {hasEarlier && <button type="button" disabled={loadingEarlier} onClick={onLoadEarlier}
                    className="self-center rounded-xl border px-4 py-2 text-sm text-muted-foreground hover:bg-accent">
                    {loadingEarlier ? "Loading…" : "Load earlier messages"}
                </button>}
                {messages.map((message, index) => <MessageBubble key={message.id} role={message.role} content={message.content}
                    usage={message.usage} onRegenerate={!isLoading && index === messages.length - 1 ? onRegenerate : undefined} />)}
                {isLoading && streamingContent && <MessageBubble role="assistant" content={streamingContent} streaming />}
                {isLoading && !streamingContent && (
                    <div className="flex items-center gap-3" aria-label="ChaiGPT is responding">
                        <ChaiMark />
                        <span className="text-sm text-muted-foreground">Thinking…</span>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>
        </div>
    );
}

const MessageBubble = memo(function MessageBubble({ role, content, streaming, usage, onRegenerate }: {
    role: string; content: string; streaming?: boolean; usage?: ResponseUsage; onRegenerate?: () => void;
}) {
    if (role === "user") {
        return (
            <div className="flex justify-end gap-3">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-secondary px-4 py-3 text-[15px] leading-6 text-secondary-foreground">{content}</div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground"><User className="size-4" /></span>
            </div>
        );
    }
    return (
        <div className="flex min-w-0 items-start gap-3">
            <ChaiMark />
            <div className="min-w-0 flex-1 pt-1">
                <p className="mb-2 text-sm font-medium">ChaiGPT</p>
                <div className="chat-prose text-[15px] leading-[26px]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                        pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
                    }}>{content}</ReactMarkdown>
                    {streaming && <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-primary" />}
                </div>
                {!streaming && <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CopyResponse content={content} />
                    {onRegenerate && <button type="button" onClick={onRegenerate} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-accent">
                        <RotateCw className="size-3.5" /> Regenerate
                    </button>}
                    {usage && <span className="text-xs text-muted-foreground">Tokens · {usage.inputTokens ?? "?"} in / {usage.outputTokens ?? "?"} out</span>}
                </div>}
            </div>
        </div>
    );
});

function CopyResponse({ content }: { content: string }) {
    const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
    async function copy() {
        try {
            await navigator.clipboard.writeText(content);
            setStatus("copied");
        } catch {
            setStatus("failed");
        }
        window.setTimeout(() => setStatus("idle"), 1800);
    }
    return (
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            {status === "copied" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy response"}
        </button>
    );
}

function CodeBlock({ children }: { children: ReactNode }) {
    const [copied, setCopied] = useState(false);
    const [saved, setSaved] = useState<"idle" | "saved" | "failed">("idle");
    const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children.props : null;
    const language = code?.className?.replace("language-", "") || "Code";
    const source = String(code?.children ?? "").replace(/\n$/, "");
    function openTool(tool: "playground" | "diff") {
        window.dispatchEvent(new CustomEvent("chaigpt:open-tool", { detail: { tool, code: source, language } }));
    }
    function review() {
        saveBotPreferences({ ...readBotPreferences(), mode: "review" });
        window.dispatchEvent(new CustomEvent("chaigpt:insert-snippet", { detail: {
            code: source, language, prompt: "Review this code for readability, correctness, and performance.",
        } }));
    }
    async function copy() {
        try {
            await navigator.clipboard.writeText(source);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }
    return (
        <div className="my-3 overflow-hidden rounded-2xl border bg-card">
            <div className="flex items-center justify-between border-b bg-muted px-4 py-2 text-xs text-muted-foreground">
                <span>{language}</span>
                <div className="flex flex-wrap items-center justify-end gap-1">
                    {/^(js|javascript|ts|typescript)$/i.test(language) && <button type="button" aria-label="Run code" title="Run code" onClick={() => openTool("playground")} className="rounded-lg p-1.5 hover:bg-accent"><Play className="size-3.5" /></button>}
                    <button type="button" aria-label="Compare code" title="Compare code" onClick={() => openTool("diff")} className="rounded-lg p-1.5 hover:bg-accent"><GitCompareArrows className="size-3.5" /></button>
                    <button type="button" aria-label="Review code" title="Review code" onClick={review} className="rounded-lg p-1.5 hover:bg-accent"><Sparkles className="size-3.5" /></button>
                    <button type="button" onClick={() => {
                        try {
                            saveSnippet(String(code?.children ?? "").replace(/\n$/, ""), language);
                            setSaved("saved");
                        } catch { setSaved("failed"); }
                    }} className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-accent">
                        <Bookmark className="size-3.5" /> {saved === "saved" ? "Saved" : saved === "failed" ? "Save failed" : "Save"}
                    </button>
                    <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-accent">
                        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
                    </button>
                </div>
            </div>
            <pre className="overflow-x-auto p-4 leading-6">{children}</pre>
        </div>
    );
}
