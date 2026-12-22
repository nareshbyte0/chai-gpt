"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { FolderOpen, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { assignProject, readWorkspace, subscribeWorkspace, workspaceServerSnapshot, workspaceSnapshot, writeWorkspace, type Project, type Workspace } from "@/lib/workspace-preferences";

export function useWorkspace(): Workspace {
    return JSON.parse(useSyncExternalStore(subscribeWorkspace, workspaceSnapshot, workspaceServerSnapshot));
}
const field = "w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function WorkspaceSettings() {
    const workspace = useWorkspace();
    const [open, setOpen] = useState(false);
    const [models, setModels] = useState<string[]>([]);
    const [draft, setDraft] = useState<Project | null>(null);
    const [notice, setNotice] = useState("");
    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        fetch("/api/models", { signal: controller.signal }).then((response) => response.json())
            .then((data: { models?: string[] }) => setModels(Array.isArray(data.models) ? data.models : []))
            .catch(() => {});
        return () => controller.abort();
    }, [open]);
    function update(next: Workspace) {
        try { writeWorkspace(next); setNotice(""); return true; }
        catch { setNotice("Could not save workspace settings in this browser."); return false; }
    }
    function saveProject() {
        if (!draft?.name.trim()) return;
        const current = readWorkspace();
        const project = { ...draft, name: draft.name.trim().slice(0, 80), context: draft.context.slice(0, 4000) };
        const exists = current.projects.some((item) => item.id === project.id);
        if (update({ ...current, projects: exists ? current.projects.map((item) => item.id === project.id ? project : item) : [...current.projects, project] })) setDraft(null);
    }
    function removeProject(id: string) {
        const current = readWorkspace();
        const assignments = Object.fromEntries(Object.entries(current.assignments).filter(([, project]) => project !== id));
        update({ ...current, projects: current.projects.filter((project) => project.id !== id), assignments });
    }
    return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setDraft(null); setNotice(""); } }}>
        <DialogTrigger render={<button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><FolderOpen className="size-4" /> Projects & models</button>} />
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[20px] sm:max-w-lg">
            <DialogHeader><DialogTitle>Projects & models</DialogTitle>
                <DialogDescription>Projects are saved in this browser. Assigned project context is sent with chat requests.</DialogDescription></DialogHeader>
            <label className="block space-y-1"><span className="text-sm font-medium">AI model</span>
                <select className={field} value={workspace.model} onChange={(event) => update({ ...readWorkspace(), model: event.target.value })}>
                    <option value="">Server default</option>
                    {models.map((model) => <option key={model} value={model}>{model}</option>)}
                </select>
                <span className="block text-xs text-muted-foreground">Available models are configured by the app owner.</span>
            </label>
            {draft ? <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); saveProject(); }}>
                <label className="block space-y-1"><span className="text-sm">Project name</span>
                    <input className={field} value={draft.name} maxLength={80} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
                <label className="block space-y-1"><span className="text-sm">Project context</span>
                    <textarea className={field} rows={5} maxLength={4000} placeholder="Languages, conventions, and goals" value={draft.context} onChange={(event) => setDraft({ ...draft, context: event.target.value })} /></label>
                <div className="flex justify-end gap-2"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border px-3 py-2 text-sm">Cancel</button>
                    <button type="submit" disabled={!draft.name.trim()} className="rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Save project</button></div>
            </form> : <div className="space-y-2">
                <div className="flex items-center justify-between"><span className="text-sm font-medium">Projects</span>
                    <button type="button" onClick={() => setDraft({ id: crypto.randomUUID(), name: "", context: "" })} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-sm"><Plus className="size-4" /> New project</button></div>
                {workspace.projects.length === 0 && <p className="text-sm text-muted-foreground">Create a project, then assign chats from the chat header.</p>}
                {workspace.projects.map((project) => <div key={project.id} className="flex items-center gap-2 rounded-xl border p-2">
                    <button type="button" onClick={() => setDraft(project)} className="min-w-0 flex-1 truncate text-left text-sm">{project.name}</button>
                    <button type="button" aria-label={"Remove project " + project.name} onClick={() => removeProject(project.id)} className="rounded-lg p-2 hover:bg-accent"><Trash2 className="size-4" /></button>
                </div>)}
            </div>}
            {notice && <p role="alert" className="text-sm text-destructive">{notice}</p>}
        </DialogContent>
    </Dialog>;
}

export function ProjectAssignment({ conversationId }: { conversationId: string }) {
    const workspace = useWorkspace();
    return <select aria-label="Chat project" className="max-w-36 rounded-lg border bg-card px-2 py-1.5 text-xs"
        value={workspace.assignments[conversationId] || ""} onChange={(event) => assignProject(conversationId, event.target.value)}>
        <option value="">No project</option>
        {workspace.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
    </select>;
}
