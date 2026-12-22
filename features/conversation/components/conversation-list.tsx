"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { isToday, isYesterday } from "date-fns";
import { Check, MessageSquare, Pencil, Pin, Search, Trash2, X } from "lucide-react";
import { useDeleteConversation } from "../hooks/use-delete-conversation";
import { getConversationPage, updateConversationTitle } from "../actions/conversation-action";
import { togglePinned } from "@/lib/workspace-preferences";
import { useWorkspace } from "./workspace-settings";

type Conversation = { id: string; title: string; updatedAt: Date };

export function ConversationList({ conversations, hasMore, onNavigate }: {
    conversations: Conversation[];
    hasMore: boolean;
    onNavigate?: () => void;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const { deleteConversation, isPending } = useDeleteConversation();
    const [query, setQuery] = useState("");
    const [searchPage, setSearchPage] = useState<{ query: string; items: Conversation[]; hasMore: boolean } | null>(null);
    const [extra, setExtra] = useState<{ items: Conversation[]; hasMore: boolean } | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [projectFilter, setProjectFilter] = useState("");
    const workspace = useWorkspace();
    const activeProjectFilter = workspace.projects.some((project) => project.id === projectFilter) ? projectFilter : "";
    const [editing, setEditing] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [error, setError] = useState("");
    const [saving, startSaving] = useTransition();
    const term = query.trim();
    useEffect(() => {
        if (!term) return;
        let cancelled = false;
        const timer = window.setTimeout(() => {
            getConversationPage(term).then((page) => {
                if (!cancelled) setSearchPage({ query: term, ...page });
            }).catch(() => {
                if (!cancelled) {
                    setSearchPage({ query: term, items: [], hasMore: false });
                    setError("Could not search conversations.");
                }
            });
        }, 300);
        return () => { cancelled = true; window.clearTimeout(timer); };
    }, [term]);
    const matchingPage = searchPage?.query === term ? searchPage : null;
    const rows = term ? matchingPage?.items || [] : [...conversations, ...(extra?.items || [])];
    const moreAvailable = term ? Boolean(matchingPage?.hasMore) : extra?.hasMore ?? hasMore;
    async function loadMore() {
        const cursor = rows.at(-1)?.id;
        if (!cursor || loadingMore) return;
        setLoadingMore(true);
        try {
            const page = await getConversationPage(term, cursor);
            if (term) {
                setSearchPage((previous) => previous?.query === term
                    ? { query: term, items: [...previous.items, ...page.items], hasMore: page.hasMore } : previous);
            } else {
                setExtra((previous) => ({ items: [...(previous?.items || []), ...page.items], hasMore: page.hasMore }));
            }
        } catch { setError("Could not load more conversations."); }
        finally { setLoadingMore(false); }
    }
    const groups: Record<string, Conversation[]> = { Pinned: [], Today: [], Yesterday: [], Previous: [] };
    const seen = new Set<string>();
    for (const conversation of rows) {
        if (seen.has(conversation.id)) continue;
        seen.add(conversation.id);
        if (activeProjectFilter && workspace.assignments[conversation.id] !== activeProjectFilter) continue;
        if (workspace.pinned.includes(conversation.id)) { groups.Pinned.push(conversation); continue; }
        const date = new Date(conversation.updatedAt);
        groups[isToday(date) ? "Today" : isYesterday(date) ? "Yesterday" : "Previous"].push(conversation);
    }

    if (!conversations.length) {
        return <p className="px-3 py-4 text-sm text-muted-foreground">No conversations yet.</p>;
    }

    function rename(id: string) {
        const nextTitle = title.trim();
        if (!nextTitle) return;
        setError("");
        startSaving(async () => {
            try {
                await updateConversationTitle(id, nextTitle);
                setEditing(null);
                router.refresh();
            } catch {
                setError("Could not rename this chat. Please try again.");
            }
        });
    }

    return (
        <div className="space-y-5">
            <label className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-muted-foreground">
                <Search className="size-4 shrink-0" />
                <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setExtra(null); setSearchPage(null); setError(""); }}
                    placeholder="Search chats" aria-label="Search conversations"
                    className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
            {workspace.projects.length > 0 && <select aria-label="Filter chats by project" value={activeProjectFilter} onChange={(event) => setProjectFilter(event.target.value)}
                className="w-full rounded-xl border bg-background px-3 py-2 text-sm">
                <option value="">All projects</option>
                {workspace.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>}
            {error && <p role="alert" className="px-2 text-xs text-destructive">{error}</p>}
            {term && !matchingPage && <p className="px-3 text-sm text-muted-foreground">Searching…</p>}
            {term && matchingPage && !Object.values(groups).some((items) => items.length) && <p className="px-3 text-sm text-muted-foreground">No matching chats.</p>}
            {Object.entries(groups).map(([label, items]) => items.length > 0 && (
                <section key={label}>
                    <h2 className="mb-2 px-3 text-xs font-medium tracking-wide text-muted-foreground">{label}</h2>
                    <ul className="space-y-1">
                        {items.map((conversation) => {
                            const active = pathname === `/chat/${conversation.id}`;
                            return (
                                <li key={conversation.id} className="group relative">
                                    {editing === conversation.id ? (
                                        <form onSubmit={(event) => { event.preventDefault(); rename(conversation.id); }} className="flex items-center gap-1 rounded-xl border bg-background p-1">
                                            <input autoFocus aria-label="Conversation name" value={title} maxLength={100}
                                                onChange={(event) => setTitle(event.target.value)}
                                                onKeyDown={(event) => { if (event.key === "Escape") setEditing(null); }}
                                                className="min-w-0 flex-1 bg-transparent px-1 text-sm outline-none" />
                                            <button type="submit" aria-label="Save name" disabled={saving || !title.trim()} className="rounded-lg p-1.5 hover:bg-accent"><Check className="size-4" /></button>
                                            <button type="button" aria-label="Cancel rename" onClick={() => setEditing(null)} className="rounded-lg p-1.5 hover:bg-accent"><X className="size-4" /></button>
                                        </form>
                                    ) : <>
                                    <Link href={`/chat/${conversation.id}`} onClick={onNavigate} aria-current={active ? "page" : undefined}
                                        className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 pr-24 text-sm transition-colors hover:bg-accent ${active ? "bg-secondary font-medium text-secondary-foreground" : ""}`}>
                                        <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                                        <span className="truncate">{conversation.title}</span>
                                    </Link>
                                    <div className="absolute right-1 top-1 flex text-muted-foreground md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                                        <button type="button" aria-label={`${workspace.pinned.includes(conversation.id) ? "Unpin" : "Pin"} conversation ${conversation.title}`}
                                            onClick={() => togglePinned(conversation.id)} className="flex size-8 items-center justify-center rounded-lg hover:bg-accent">
                                            <Pin className={`size-3.5 ${workspace.pinned.includes(conversation.id) ? "fill-current" : ""}`} />
                                        </button>
                                        <button type="button" aria-label={`Rename conversation ${conversation.title}`}
                                            onClick={() => { setTitle(conversation.title); setEditing(conversation.id); setError(""); }}
                                            className="flex size-8 items-center justify-center rounded-lg hover:bg-accent">
                                            <Pencil className="size-3.5" />
                                        </button>
                                        <button type="button" aria-label={`Delete conversation ${conversation.title}`} disabled={isPending}
                                            onClick={() => deleteConversation(conversation.id)}
                                            className="flex size-8 items-center justify-center rounded-lg hover:bg-accent hover:text-destructive">
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                    </>}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
            {moreAvailable && <button type="button" disabled={loadingMore} onClick={() => void loadMore()}
                className="w-full rounded-xl border px-3 py-2 text-sm text-muted-foreground hover:bg-accent">
                {loadingMore ? "Loading…" : "Load more chats"}
            </button>}
        </div>
    );
}
