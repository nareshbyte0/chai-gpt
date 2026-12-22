"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Code2, Bug, ListChecks, LayoutGrid } from "lucide-react";
import { WorkspaceArt } from "./workspace-art";
import { ChatInput } from "./chat-input";
import { createConversation } from "../actions/conversation-action";
import { readBotPreferences, saveBotPreferences } from "@/lib/bot-preferences";

const starters = [
    { title: "Write code", mode: "build", icon: Code2, description: "Turn an idea into a working example.", prompt: "Write a TypeScript utility to group an array by a key." },
    { title: "Explain code", mode: "explain", icon: BookOpen, description: "Understand a concept step by step.", prompt: "Explain React useMemo with a small example." },
    { title: "Debug an issue", mode: "debug", icon: Bug, description: "Find the cause and work toward a fix.", prompt: "Help me debug a JavaScript error. Ask for the error and relevant code." },
    { title: "Plan a project", mode: "general", icon: ListChecks, description: "Break a project into practical steps.", prompt: "Break a simple task tracker app into implementation steps." },
] as const;

export function HomeWorkspace() {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState("");

    function selectStarter(starter: (typeof starters)[number]) {
        saveBotPreferences({ ...readBotPreferences(), mode: starter.mode });
        window.dispatchEvent(new CustomEvent("chaigpt:studio-prompt", { detail: starter.prompt }));
    }

    function startChat(prompt: string) {
        if (pending) return;
        setError("");
        startTransition(async () => {
            try {
                const conversation = await createConversation(prompt.slice(0, 50));
                sessionStorage.setItem(`chaigpt:pending:${conversation.id}`, prompt);
                router.push(`/chat/${conversation.id}`);
            } catch { setError("Could not start a chat. Please try again."); }
        });
    }

    return <div className="flex min-h-0 flex-1 flex-col">
        <header className="workspace-topbar">
            <div className="flex items-center gap-2.5"><LayoutGrid className="size-4 text-muted-foreground" /><span>Workspace</span><span className="text-muted-foreground">/</span><span className="text-muted-foreground">Overview</span></div>
            <span className="workspace-badge"><span /> Personal workspace</span>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-8 md:px-10 md:py-12">
            <div className="workspace-content mx-auto w-full max-w-[900px]">
                <section className="workspace-intro">
                    <div className="min-w-0">
                        <p className="workspace-eyebrow"><span /> Developer workspace</p>
                        <h1 className="workspace-title">What are we building?</h1>
                        <p className="mt-3 max-w-xl text-[15px] leading-6 text-muted-foreground">Write, understand, and refine code with your coding assistant.</p>
                    </div>
                    <WorkspaceArt />
                </section>
                <ChatInput variant="home" onSend={startChat} isLoading={false} disabled={pending} />
                {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
                <section className="mt-9" aria-labelledby="starter-heading">
                    <p className="workspace-eyebrow">Quick start</p>
                    <h2 id="starter-heading" className="mb-4 mt-1 text-xl font-semibold tracking-[-0.04em]">Start with a task</h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Starter prompts">
                        {starters.map((starter) => {
                            const { title, icon: Icon, description } = starter;
                            return <button key={title} type="button" disabled={pending} onClick={() => selectStarter(starter)} className="task-card">
                                <span className="task-icon"><Icon className="size-5" /></span>
                                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{title}</span>
                                    <span className="mt-1 block text-sm leading-5 text-muted-foreground">{description}</span></span>
                                <ArrowUpRight className="task-arrow" />
                            </button>;
                        })}
                    </div>
                </section>
            </div>
        </div>
    </div>;
}
