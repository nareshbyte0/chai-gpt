"use client";

import { useRef, useState } from "react";
import { lineDiff, type DiffLine } from "@/lib/line-diff";
import { reviseFile, validStudioPath, type StudioFile, type StudioProject } from "@/lib/studio-store";
import { loadRepositoryFile } from "@/lib/github-import";
import { projectZip } from "@/lib/studio-projects";

const keywords = ["const", "let", "function", "return", "if", "else", "for", "while", "class", "interface", "type", "import", "export", "from", "async", "await", "def", "print", "try", "catch", "throw", "true", "false", "null", "console", "map", "reduce"];
const tokens = /(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`|\b[a-zA-Z_$][\w$]*\b|\b\d+(?:\.\d+)?\b)/g;
function highlight(source: string) {
    return source.split(tokens).map((part, index) => {
        const color = /^(\/\/|#)/.test(part) ? "text-muted-foreground" : /^["'`]/.test(part) ? "text-amber-700 dark:text-amber-300" :
            keywords.includes(part) ? "text-primary font-semibold" : /^\d/.test(part) ? "text-sky-700 dark:text-sky-300" : "";
        return <span key={index} className={color}>{part}</span>;
    });
}
export function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function HighlightEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const input = useRef<HTMLTextAreaElement>(null);
    const preview = useRef<HTMLPreElement>(null);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [prefix, setPrefix] = useState("");
    function insert(text: string, replace = 0) {
        const el = input.current;
        if (!el) return;
        const start = el.selectionStart - replace, end = el.selectionEnd;
        onChange(value.slice(0, start) + text + value.slice(end));
        setSuggestions([]);
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + text.length, start + text.length); });
    }
    return <div className="relative overflow-hidden rounded-xl border bg-background">
        <pre ref={preview} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre p-3 font-mono text-sm leading-6">{highlight(value)}{"\n"}</pre>
        <textarea ref={input} aria-label="File editor" spellCheck={false} value={value} maxLength={50000}
            className="relative block min-h-72 w-full resize-y overflow-auto whitespace-pre bg-transparent p-3 font-mono text-sm leading-6 text-transparent caret-foreground outline-none selection:bg-primary/25"
            onScroll={(event) => { if (preview.current) { preview.current.scrollTop = event.currentTarget.scrollTop; preview.current.scrollLeft = event.currentTarget.scrollLeft; } }}
            onChange={(event) => { onChange(event.target.value); setSuggestions([]); }}
            onKeyDown={(event) => {
                if (event.key === "Tab") { event.preventDefault(); insert("  "); }
                if ((event.ctrlKey || event.metaKey) && event.code === "Space") {
                    event.preventDefault();
                    const word = value.slice(0, event.currentTarget.selectionStart).match(/[\w$]+$/)?.[0] || "";
                    setPrefix(word); setSuggestions(keywords.filter((item) => item.startsWith(word)).slice(0, 8));
                }
                if (event.key === "Escape") setSuggestions([]);
            }} />
        {suggestions.length > 0 && <div className="relative flex flex-wrap gap-1 border-t bg-card p-2">
            {suggestions.map((word) => <button key={word} type="button" onClick={() => insert(word, prefix.length)} className="rounded-lg bg-secondary px-2 py-1 text-xs">{word}</button>)}
        </div>}
    </div>;
}

export function StudioEditor({ project, update, ask }: {
    project: StudioProject; update: (project: StudioProject) => void; ask: (text: string) => void;
}) {
    const [path, setPath] = useState(project.files[0]?.path || "");
    const [newPath, setNewPath] = useState("");
    const [search, setSearch] = useState("");
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(false);
    const file = project.files.find((item) => item.path === path);
    async function selectFile(next: StudioFile) {
        setPath(next.path); setNotice("");
        if (next.content !== undefined || !next.sha || !project.repository) return;
        setLoading(true);
        try {
            const content = await loadRepositoryFile(project.repository, next.sha);
            update({ ...project, files: project.files.map((item) => item.path === next.path ? reviseFile(item, content) : item) });
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not load file."); }
        finally { setLoading(false); }
    }
    function addFile() {
        const name = newPath.trim();
        if (!validStudioPath(name) || project.files.some((item) => item.path === name)) {
            setNotice("Enter a unique relative file path."); return;
        }
        update({ ...project, files: [...project.files, { path: name, content: "", revisions: [] }] });
        setPath(name); setNewPath(""); setNotice("");
    }
    return <div className="grid min-h-0 gap-4 md:grid-cols-[210px_1fr]">
        <div className="min-w-0 space-y-2 rounded-xl border p-3">
            <input aria-label="Search files" placeholder="Search files" value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-lg border bg-background px-2 py-1.5 text-sm" />
            <div className="max-h-52 space-y-1 overflow-auto md:max-h-96">
                {project.files.filter((item) => item.path.toLowerCase().includes(search.toLowerCase())).map((item) =>
                    <button key={item.path} type="button" onClick={() => void selectFile(item)} className={path === item.path ? "block w-full truncate rounded-lg bg-secondary px-2 py-1.5 text-left text-xs" : "block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs hover:bg-accent"}>{item.path}</button>)}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); addFile(); }} className="flex gap-1">
                <input aria-label="New file path" placeholder="file.ts" value={newPath} onChange={(event) => setNewPath(event.target.value)} className="min-w-0 flex-1 rounded-lg border bg-background px-2 text-xs" />
                <button type="submit" className="rounded-lg border px-2 py-1 text-xs">Add</button>
            </form>
            {notice && <p role="status" className="text-xs text-muted-foreground">{notice}</p>}
        </div>
        <FileEditor key={path + ":" + (file?.content === undefined ? "unloaded" : "loaded")} file={file} loading={loading} notice={notice}
            onLoad={() => { if (file) void selectFile(file); }}
            onSave={(content) => { if (file) update({ ...project, files: project.files.map((item) => item.path === path ? reviseFile(item, content) : item) }); }}
            ask={ask} />
        <button type="button" className="justify-self-start rounded-xl border px-3 py-2 text-sm" onClick={() => {
            const loaded = project.files.filter((item): item is StudioFile & { content: string } => item.content !== undefined);
            try { downloadBlob(projectZip(loaded), project.name.replace(/[^a-zA-Z0-9_-]/g, "-") + ".zip"); }
            catch { setNotice("Could not export these files."); }
        }}>Export loaded files as ZIP</button>
    </div>;
}
function FileEditor({ file, loading, notice, onLoad, onSave, ask }: {
    file?: StudioFile; loading: boolean; notice: string; onLoad: () => void; onSave: (content: string) => void; ask: (text: string) => void;
}) {
    const [draft, setDraft] = useState(file?.content || "");
    const [revision, setRevision] = useState("");
    const [diff, setDiff] = useState<DiffLine[] | null>(null);
    const [error, setError] = useState("");
    if (!file) return <p className="text-sm text-muted-foreground">Add or select a file.</p>;
    if (file.content === undefined) return <div><button type="button" onClick={onLoad} disabled={loading} className="rounded-xl border px-3 py-2 text-sm">{loading ? "Loading…" : "Load file"}</button>{notice && <p role="alert">{notice}</p>}</div>;
    return <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="truncate text-sm font-medium">{file.path}</p>
            <div className="flex gap-2">
                <button type="button" onClick={() => ask("Explain this file " + file.path + ":\n\n```\n" + draft + "\n```")} className="rounded-lg border px-2 py-1 text-xs">Ask chat</button>
                <button type="button" disabled={draft === file.content} onClick={() => onSave(draft)} className="rounded-lg bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:opacity-50">Save version</button>
            </div>
        </div>
        <HighlightEditor value={draft} onChange={setDraft} />
        <p className="text-xs text-muted-foreground">Tab inserts spaces. Ctrl/⌘ + Space suggests keywords.</p>
        {file.revisions.length > 0 && <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Version history" value={revision} onChange={(event) => { setRevision(event.target.value); setDiff(null); }} className="rounded-lg border bg-background px-2 py-1.5 text-xs">
                <option value="">Version history</option>{file.revisions.map((item, index) => <option key={index} value={String(index)}>{new Date(item.at).toLocaleString()}</option>)}
            </select>
            {revision !== "" && <><button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => {
                try { setDiff(lineDiff(file.revisions[Number(revision)].content, draft)); setError(""); }
                catch { setError("Comparison supports up to 300 lines."); }
            }}>Compare</button><button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => { setDraft(file.revisions[Number(revision)].content); setDiff(null); }}>Restore to editor</button></>}
        </div>}
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        {diff && <pre className="max-h-48 overflow-auto rounded-xl border p-2 text-xs">{diff.map((line, index) => <div key={index} className={line.kind === "added" ? "text-green-700 dark:text-green-300" : line.kind === "removed" ? "text-red-700 dark:text-red-300" : ""}>{line.kind === "added" ? "+ " : line.kind === "removed" ? "- " : "  "}{line.text}</div>)}</pre>}
    </div>;
}
