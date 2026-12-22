"use client";

import { useEffect, useState } from "react";
import { UserButton, useUser } from "@clerk/nextjs";
import { Menu, SquarePen, X } from "lucide-react";
import { ChaiBrand } from "./chai-brand";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { ConversationList } from "./conversation-list";
import { BotSettings } from "./bot-settings";
import { SavedSnippets } from "./saved-snippets";
import { WorkspaceSettings } from "./workspace-settings";
import { CodeTools } from "./code-tools";
import { StudioLauncher } from "./studio-launcher";
import { useNewConversation } from "../hooks/use-new-conversation";

type Conversation = { id: string; title: string; updatedAt: Date };

export function AppSidebar({ conversations, hasMore }: { conversations: Conversation[]; hasMore: boolean }) {
    const { create, isPending } = useNewConversation();
    const { user } = useUser();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") setOpen(false);
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open]);

    function newChat() {
        setOpen(false);
        create();
    }

    return (
        <>
            <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b bg-sidebar px-3 lg:hidden">
                <button type="button" aria-label="Open navigation drawer" onClick={() => setOpen(true)} className="flex size-11 items-center justify-center rounded-xl hover:bg-accent">
                    <Menu className="size-5" />
                </button>
                <ChaiBrand />
                <button type="button" aria-label="Start new chat" onClick={newChat} disabled={isPending} className="flex size-11 items-center justify-center rounded-xl hover:bg-accent">
                    <SquarePen className="size-5" />
                </button>
            </header>
            {open && <button type="button" aria-label="Close navigation drawer" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/45 lg:hidden" />}
            <aside className={`workspace-sidebar fixed inset-y-0 left-0 z-50 flex w-[260px] shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground transition-transform duration-250 lg:static lg:visible lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`} aria-label="Conversation history">
                <div className="flex items-center justify-between px-5 pt-5 pb-4">
                    <ChaiBrand onNavigate={() => setOpen(false)} />
                    <button type="button" aria-label="Close navigation drawer" onClick={() => setOpen(false)} className="flex size-10 items-center justify-center rounded-xl lg:hidden">
                        <X className="size-5" />
                    </button>
                </div>
                <div className="px-4 pb-5">
                    <button type="button" onClick={newChat} disabled={isPending} className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent disabled:opacity-60">
                        <span className="grid size-7 place-items-center rounded-lg bg-secondary text-primary"><SquarePen className="size-4" /></span> New chat
                    </button>
                </div>
                <nav className="min-h-0 flex-1 overflow-y-auto border-t px-3 py-4">
                    <ConversationList conversations={conversations} hasMore={hasMore} onNavigate={() => setOpen(false)} />
                </nav>
                <div className="sidebar-tools border-t px-3 py-2">
                    <p className="sidebar-caption">Developer tools</p>
                    <SavedSnippets />
                    <CodeTools />
                    <StudioLauncher onNavigate={() => setOpen(false)} />
                    <WorkspaceSettings />
                    <BotSettings />
                </div>
                <div className="flex items-center gap-2 border-t px-4 py-4">
                    <UserButton />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{user?.fullName || user?.username || "Your account"}</p>
                        <p className="truncate text-xs text-muted-foreground">{user?.primaryEmailAddress?.emailAddress || "Personal workspace"}</p>
                    </div>
                    <ModeToggle />
                </div>
            </aside>
        </>
    );
}
