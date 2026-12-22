"use client";

import { useState } from "react";
import { Bookmark, Copy, Pencil, Plus, Search, Trash2, ArrowDownToLine } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { readSnippets, writeSnippets, type SavedSnippet } from "@/lib/saved-snippets";

const actionClass = "rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground";
const fieldClass = "w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function SavedSnippets() {
    const [open, setOpen] = useState(false);
    const [snippets, setSnippets] = useState<SavedSnippet[]>([]);
    const [notice, setNotice] = useState("");
    const [query, setQuery] = useState("");
    const [editing, setEditing] = useState<SavedSnippet | null>(null);

    function persist(next: SavedSnippet[]) {
        try {
            writeSnippets(next);
            setSnippets(next);
            setNotice("");
            return true;
        } catch {
            setNotice("Could not update saved snippets in this browser.");
            return false;
        }
    }
    function add() {
        setNotice("");
        setEditing({ id: crypto.randomUUID(), title: "", language: "text", code: "", createdAt: new Date().toISOString() });
    }
    function save() {
        if (!editing || !editing.code.trim()) return;
        const updated = { ...editing, title: editing.title?.trim().slice(0, 80), language: editing.language.trim().slice(0, 40) || "text" };
        const exists = snippets.some((snippet) => snippet.id === editing.id);
        const next = exists ? snippets.map((snippet) => snippet.id === editing.id ? updated : snippet) : [updated, ...snippets];
        if (next.length > 100) { setNotice("The library holds up to 100 snippets."); return; }
        if (persist(next)) { setEditing(null); setQuery(""); }
    }
    async function copy(code: string) {
        try {
            await navigator.clipboard.writeText(code);
            setNotice("Copied to clipboard.");
        } catch {
            setNotice("Could not copy this snippet.");
        }
    }
    function insert(snippet: SavedSnippet) {
        setOpen(false);
        window.dispatchEvent(new CustomEvent("chaigpt:insert-snippet", { detail: snippet }));
    }
    const filtered = snippets.filter((snippet) =>
        [snippet.title || "", snippet.language, snippet.code].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())));

    return (
        <Dialog open={open} onOpenChange={(next) => {
            setOpen(next);
            if (next) { setSnippets(readSnippets()); setNotice(""); setQuery(""); setEditing(null); }
        }}>
            <DialogTrigger render={<button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><Bookmark className="size-4" /> Saved snippets</button>} />
            <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[20px] sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Saved snippets</DialogTitle>
                    <DialogDescription>Manage code snippets stored in this browser.</DialogDescription>
                </DialogHeader>
                {editing ? <form onSubmit={(event) => { event.preventDefault(); save(); }} className="space-y-3">
                    <label className="block space-y-1"><span className="text-sm">Title</span>
                        <input className={fieldClass} maxLength={80} value={editing.title || ""} onChange={(event) => setEditing({ ...editing, title: event.target.value })} placeholder="e.g. Array helper" />
                    </label>
                    <label className="block space-y-1"><span className="text-sm">Language</span>
                        <input className={fieldClass} maxLength={40} value={editing.language} onChange={(event) => setEditing({ ...editing, language: event.target.value })} />
                    </label>
                    <label className="block space-y-1"><span className="text-sm">Code</span>
                        <textarea className={fieldClass + " font-mono"} rows={8} value={editing.code} onChange={(event) => setEditing({ ...editing, code: event.target.value })} />
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => { setEditing(null); setNotice(""); }} className="rounded-xl border px-3 py-2 text-sm">Cancel</button>
                        <button type="submit" disabled={!editing.code.trim()} className="rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Save snippet</button>
                    </div>
                </form> : <>
                    <div className="flex items-center gap-2">
                        <div className="relative min-w-0 flex-1">
                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                            <input aria-label="Search snippets" className={fieldClass + " pl-9"} placeholder="Search snippets" value={query} onChange={(event) => setQuery(event.target.value)} />
                        </div>
                        <button type="button" onClick={add} className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground"><Plus className="size-4" /> New</button>
                    </div>
                    {filtered.length === 0 && <p className="text-sm text-muted-foreground">{query ? "No matching snippets." : "Save a code block from a reply or create a snippet."}</p>}
                    {filtered.map((snippet) => <div key={snippet.id} className="rounded-xl border p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="min-w-0"><p className="truncate text-sm font-medium">{snippet.title || snippet.language + " snippet"}</p>
                                <p className="text-xs text-muted-foreground">{snippet.language}</p></div>
                            <div className="flex shrink-0 gap-0.5">
                                <button type="button" aria-label="Insert snippet into chat" title="Insert into chat" onClick={() => insert(snippet)} className={actionClass}><ArrowDownToLine className="size-4" /></button>
                                <button type="button" aria-label="Copy snippet" title="Copy" onClick={() => void copy(snippet.code)} className={actionClass}><Copy className="size-4" /></button>
                                <button type="button" aria-label="Edit snippet" title="Edit" onClick={() => { setEditing(snippet); setNotice(""); }} className={actionClass}><Pencil className="size-4" /></button>
                                <button type="button" aria-label="Remove snippet" title="Remove" onClick={() => persist(snippets.filter((item) => item.id !== snippet.id))} className={actionClass}><Trash2 className="size-4" /></button>
                            </div>
                        </div>
                        <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs">{snippet.code}</pre>
                    </div>)}
                </>}
                {notice && <p role="status" className="text-xs text-muted-foreground">{notice}</p>}
            </DialogContent>
        </Dialog>
    );
}
