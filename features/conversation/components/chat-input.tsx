"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUp, BookOpen, Code2, FileCheck, Paperclip, Search, Square, X } from "lucide-react";
import { readBotPreferences, saveBotPreferences, type BotPreferences } from "@/lib/bot-preferences";
import type { SavedSnippet } from "@/lib/saved-snippets";
import { VoiceInput } from "./voice-input";

function subscribePreferences(callback: () => void) {
    window.addEventListener("chaigpt:preferences-changed", callback);
    window.addEventListener("storage", callback);
    return () => {
        window.removeEventListener("chaigpt:preferences-changed", callback);
        window.removeEventListener("storage", callback);
    };
}
const preferenceSnapshot = () => JSON.stringify(readBotPreferences());
const serverSnapshot = () => "";

const quickPrompts = [
    { command: "/write", label: "Write code", mode: "build", icon: Code2, prompt: "Write code for " },
    { command: "/explain", label: "Explain code", mode: "explain", icon: BookOpen, prompt: "Explain " },
    { command: "/debug", label: "Debug code", mode: "debug", icon: Search, prompt: "Help me debug " },
    { command: "/test", label: "Write tests", mode: "tests", icon: FileCheck, prompt: "Write unit tests for " },
] as const;
const homeModes = [
    { label: "General", mode: "general" }, { label: "Code", mode: "build" }, { label: "Debug", mode: "debug" },
    { label: "Review", mode: "review" }, { label: "Explain", mode: "explain" },
] as const;

type Props = {
    onSend: (message: string) => void;
    isLoading: boolean;
    onStop?: () => void;
    variant?: "home" | "chat";
    disabled?: boolean;
};

export function ChatInput({ onSend, isLoading, onStop, variant = "chat", disabled = false }: Props) {
    const [input, setInput] = useState("");
    const [attachment, setAttachment] = useState<{ name: string; content: string } | null>(null);
    const [fileError, setFileError] = useState("");
    const [commandIndex, setCommandIndex] = useState(0);
    const [commandsDismissed, setCommandsDismissed] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const snapshot = useSyncExternalStore(subscribePreferences, preferenceSnapshot, serverSnapshot);
    const preferences: BotPreferences = snapshot ? JSON.parse(snapshot) : readBotPreferences();
    const matchingCommands = !commandsDismissed && /^\/[a-z]*$/i.test(input)
        ? quickPrompts.filter((item) => item.command.startsWith(input.toLowerCase())) : [];

    useLayoutEffect(() => {
        const element = textareaRef.current;
        if (!element) return;
        element.style.height = "auto";
        element.style.height = Math.min(element.scrollHeight, 240) + "px";
    }, [input]);

    useEffect(() => {
        function focusComposer(event: KeyboardEvent) {
            if (document.activeElement?.closest('[role="dialog"]')) return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.altKey) {
                event.preventDefault();
                textareaRef.current?.focus();
            }
        }
        window.addEventListener("keydown", focusComposer);
        return () => window.removeEventListener("keydown", focusComposer);
    }, []);

    function choosePrompt(item: (typeof quickPrompts)[number]) {
        setInput(item.prompt);
        setCommandsDismissed(true);
        setCommandIndex(0);
        saveBotPreferences({ ...preferences, mode: item.mode });
        textareaRef.current?.focus();
    }

    useEffect(() => {
        function insertStudioPrompt(event: Event) {
            const prompt = (event as CustomEvent<string>).detail;
            if (typeof prompt !== "string") return;
            setInput((current) => current.trimEnd() ? current.trimEnd() + "\n\n" + prompt : prompt);
            window.setTimeout(() => textareaRef.current?.focus(), 0);
        }
        window.addEventListener("chaigpt:studio-prompt", insertStudioPrompt);
        return () => window.removeEventListener("chaigpt:studio-prompt", insertStudioPrompt);
    }, []);

    useEffect(() => {
        function insertSnippet(event: Event) {
            const snippet = (event as CustomEvent<SavedSnippet & { prompt?: string }>).detail;
            if (!snippet || typeof snippet.code !== "string") return;
            const longestFence = Math.max(2, ...Array.from(snippet.code.matchAll(/`+/g), (match) => match[0].length));
            const fence = "`".repeat(longestFence + 1);
            const language = snippet.language === "text" || snippet.language === "Code" ? "" : snippet.language.replace(/[^a-zA-Z0-9_+-]/g, "");
            const block = (snippet.prompt ? snippet.prompt + "\n\n" : "") + fence + language + "\n" + snippet.code + "\n" + fence;
            setInput((current) => current.trimEnd() ? current.trimEnd() + "\n\n" + block : block);
            window.setTimeout(() => textareaRef.current?.focus(), 0);
        }
        window.addEventListener("chaigpt:insert-snippet", insertSnippet);
        return () => window.removeEventListener("chaigpt:insert-snippet", insertSnippet);
    }, []);

    async function attachFile(file?: File) {
        if (!file) return;
        setFileError("");
        if (file.size > 32768) {
            setFileError("Choose a text or code file under 32 KB.");
            return;
        }
        try {
            const content = await file.text();
            if (content.includes(String.fromCharCode(0))) throw new Error("Binary file");
            setAttachment({ name: file.name, content });
        } catch {
            setFileError("Could not read this file. Choose a text or code file.");
        }
    }

    function send() {
        if (matchingCommands.length) {
            choosePrompt(matchingCommands[commandIndex] || matchingCommands[0]);
            return;
        }
        const message = input.trim() || (attachment ? "Explain this code." : "");
        if (!message || isLoading || disabled) return;
        setInput("");
        if (textareaRef.current) textareaRef.current.style.height = "auto";
        const fence = "`".repeat(4);
        onSend(attachment ? message + "\n\nFile: " + attachment.name + "\n" + fence + "\n" + attachment.content + "\n" + fence : message);
        setAttachment(null);
        setFileError("");
    }

    return (
        <div className={variant === "chat" ? "chat-composer border-t bg-background px-4 py-4 md:px-6" : "composer-home"}>
            <div className={variant === "chat" ? "mx-auto max-w-3xl" : "w-full"}>
                {variant === "home" && <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Coding task mode">
                    {homeModes.map(({ label, mode }) => <button type="button" key={mode} aria-pressed={preferences.mode === mode}
                        className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${preferences.mode === mode ? "border-primary bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground hover:bg-accent"}`}
                        onClick={() => saveBotPreferences({ ...preferences, mode })}>{label}</button>)}
                </div>}
                <form onSubmit={(event) => { event.preventDefault(); send(); }}
                    className="composer-surface relative rounded-[20px] border border-input bg-card p-3 shadow-sm transition-[border-color,box-shadow] focus-within:border-primary/70 focus-within:shadow-md md:p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Code2 className="size-4" /></span>
                            Coding assistant
                        </div>
                        {input && <button type="button" aria-label="Clear draft" title="Clear draft" onClick={() => { setInput(""); textareaRef.current?.focus(); }}
                            className="rounded-lg p-2 text-muted-foreground hover:bg-accent"><X className="size-4" /></button>}
                    </div>
                    <textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(event) => {
                            setInput(event.target.value);
                            setCommandsDismissed(false);
                            setCommandIndex(0);
                        }}
                        onKeyDown={(event) => {
                            if (event.nativeEvent.isComposing) return;
                            if (matchingCommands.length) {
                                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                                    event.preventDefault();
                                    setCommandIndex((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + matchingCommands.length) % matchingCommands.length);
                                    return;
                                }
                                if (event.key === "Escape") { event.preventDefault(); setCommandsDismissed(true); return; }
                                if (event.key === "Enter" && !event.shiftKey) {
                                    event.preventDefault();
                                    choosePrompt(matchingCommands[commandIndex] || matchingCommands[0]);
                                    return;
                                }
                            }
                            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                                event.preventDefault();
                                send();
                            }
                        }}
                        aria-label="Ask ChaiGPT anything"
                        aria-keyshortcuts="Control+k Meta+k"
                        placeholder="Ask a coding question or paste code..."
                        rows={variant === "home" ? 3 : 2}
                        className="block max-h-[240px] w-full resize-none bg-transparent px-1 text-[15px] leading-6 outline-none placeholder:text-muted-foreground"
                    />
                    {matchingCommands.length > 0 && <div className="mb-2 rounded-xl border bg-popover p-1" aria-label="Available commands">
                        {matchingCommands.map((item, index) => <button type="button" key={item.command}
                            onClick={() => choosePrompt(item)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${index === commandIndex ? "bg-accent" : "hover:bg-accent"}`}>
                            <item.icon className="size-4" /> <span>{item.label}</span><span className="ml-auto text-xs text-muted-foreground">{item.command}</span>
                        </button>)}
                    </div>}
                    {attachment && <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-secondary px-2 py-1 text-xs">
                        <Paperclip className="size-3.5" /> {attachment.name}
                        <button type="button" aria-label="Remove attachment" onClick={() => setAttachment(null)}><X className="size-3.5" /></button>
                    </div>}
                    {fileError && <p role="alert" className="mt-1 text-xs text-destructive">{fileError}</p>}
                    <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <input ref={fileRef} type="file" hidden accept=".txt,.md,.ts,.tsx,.js,.jsx,.py,.java,.c,.cpp,.cs,.go,.rs,.html,.css,.json,.sql,.rb,.php,.swift,.kt" onChange={(event) => {
                                void attachFile(event.target.files?.[0]);
                                event.target.value = "";
                            }} />
                            <button type="button" aria-label="Attach code file" title="Attach code file" onClick={() => fileRef.current?.click()} className="rounded-lg p-2 text-muted-foreground hover:bg-accent"><Paperclip className="size-4" /></button>
                            <VoiceInput onText={(text) => setInput((current) => current.trimEnd() ? current.trimEnd() + " " + text : text)} />
                            {variant === "chat" && <select aria-label="Task mode" value={preferences.mode} onChange={(event) => saveBotPreferences({ ...preferences, mode: event.target.value as BotPreferences["mode"] })} className="rounded-lg border bg-background px-2 py-1.5 text-xs">
                                <option value="general">General</option><option value="build">Write code</option><option value="explain">Explain</option><option value="debug">Debug</option><option value="tests">Write tests</option><option value="review">Review</option><option value="learn">Learn</option>
                            </select>}
                            <span className="hidden text-xs text-muted-foreground lg:inline">Type / for commands · Ctrl/⌘ K to focus</span>
                        </div>
                        {isLoading && onStop ? (
                            <button type="button" onClick={onStop} className="flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-secondary px-3 text-xs font-medium text-secondary-foreground">
                                <Square className="size-3.5 fill-current" /> Stop generating
                            </button>
                        ) : (
                            <button type="submit" aria-label="Send message" disabled={(!input.trim() && !attachment) || disabled}
                                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40">
                                <ArrowUp className="size-5" />
                            </button>
                        )}
                    </div>
                </form>
                {variant === "chat" && <p className="mt-2 text-center text-xs text-muted-foreground">ChaiGPT can make mistakes. Consider checking important information.</p>}
            </div>
        </div>
    );
}
