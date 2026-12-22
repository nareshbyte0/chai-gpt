"use client";

import { useState, useSyncExternalStore } from "react";
import { Activity, BookOpen, FileCode2, FolderOpen, GraduationCap, MessagesSquare, Workflow } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { readStudio, recordActivity, studioServerSnapshot, studioSnapshot, subscribeStudio, writeStudio, type Studio, type StudioProject, type StudioPrompt } from "@/lib/studio-store";
import { importRepository } from "@/lib/github-import";
import { readBotPreferences, saveBotPreferences, type CodingMode } from "@/lib/bot-preferences";
import { readWorkspace } from "@/lib/workspace-preferences";
import { StudioEditor } from "./studio-editor";
import ReactMarkdown from "react-markdown";
import { downloadBlob } from "./studio-editor";

const tabs = [
    ["projects", "Projects", FolderOpen], ["editor", "Editor & history", FileCode2],
    ["prompts", "Prompt library", MessagesSquare], ["tutor", "Tutor & progress", GraduationCap],
    ["interview", "Interview practice", BookOpen], ["visuals", "Docs & flowcharts", Workflow],
    ["analytics", "Analytics", Activity],
] as const;
type Tab = (typeof tabs)[number][0];
const starterPrompts: StudioPrompt[] = [
    { id: "explain", title: "Explain a concept", text: "Explain this programming concept with a small example.\n\n" },
    { id: "tests", title: "Write unit tests", text: "Write unit tests for this code, including edge cases.\n\n" },
    { id: "docs", title: "Document code", text: "Write concise documentation for this code, including usage examples.\n\n" },
];
const field = "w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const primary = "rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50";
const secondary = "rounded-xl border bg-card px-3 py-2 text-sm hover:bg-accent";

export function DeveloperStudio({ onClose, onNavigate }: { onClose: () => void; onNavigate?: () => void }) {
    const studio = JSON.parse(useSyncExternalStore(subscribeStudio, studioSnapshot, studioServerSnapshot)) as Studio;
    const [tab, setTab] = useState<Tab>("projects");
    const [selected, setSelected] = useState("");
    const [repo, setRepo] = useState("");
    const [description, setDescription] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [name, setName] = useState("");
    const [projectName, setProjectName] = useState("");
    const [promptText, setPromptText] = useState("");
    const [editingPrompt, setEditingPrompt] = useState("");
    const [query, setQuery] = useState("");
    const [topic, setTopic] = useState("");
    const [level, setLevel] = useState("Beginner");
    const [source, setSource] = useState("");
    const [flowSource, setFlowSource] = useState("");
    const [docs, setDocs] = useState("");
    const [steps, setSteps] = useState("Start\nRead input\nProcess input\nReturn result");
    const project = studio.projects.find((item) => item.id === selected) || studio.projects[0];

    function save(next: Studio) {
        try { writeStudio(next); setNotice(""); return true; }
        catch { setNotice("Browser storage is full or unavailable. Export your files before adding more."); return false; }
    }
    function addProject(next: StudioProject) {
        const current = readStudio();
        if (current.projects.length >= 20) { setNotice("The studio supports up to 20 projects."); return; }
        if (save({ ...current, projects: [next, ...current.projects] })) { setSelected(next.id); setTab("editor"); }
    }
    function updateProject(next: StudioProject) {
        const current = readStudio();
        save({ ...current, projects: current.projects.map((item) => item.id === next.id ? next : item) });
    }
    function ask(text: string, mode: CodingMode = "general") {
        try { saveBotPreferences({ ...readBotPreferences(), mode }); recordActivity("Studio: " + tab); } catch { /* Chat can still open if storage is unavailable. */ }
        onClose(); onNavigate?.();
        window.dispatchEvent(new CustomEvent("chaigpt:studio-prompt", { detail: text }));
    }
    async function importRepo() {
        setBusy(true); setNotice("");
        try {
            const result = await importRepository(repo);
            addProject(result.project);
            if (result.truncated) setNotice("GitHub returned a limited file list.");
            setRepo("");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Import failed."); }
        finally { setBusy(false); }
    }
    async function generate() {
        setBusy(true); setNotice("");
        try {
            const response = await fetch("/api/generate-project", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ description, model: readWorkspace().model }) });
            const data = await response.json();
            if (!response.ok || !data.project) throw new Error(data.error || "Generation failed.");
            addProject(data.project);
            try { recordActivity("Project generated", data.usage?.input, data.usage?.output); } catch { /* Storage notice is handled on save. */ }
            setDescription("");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Generation failed."); }
        finally { setBusy(false); }
    }
    async function assist(kind: "docs" | "flow") {
        setBusy(true); setNotice("");
        try {
            const response = await fetch("/api/studio-assist", { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ kind, source: kind === "docs" ? source : flowSource, model: readWorkspace().model }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "AI tool failed.");
            if (kind === "docs") setDocs(data.text);
            else if (Array.isArray(data.steps)) setSteps(data.steps.join("\n"));
            try { recordActivity(kind === "docs" ? "Documentation generated" : "Flowchart generated", data.usage?.input, data.usage?.output); } catch { /* Keep the generated result visible. */ }
        } catch (error) { setNotice(error instanceof Error ? error.message : "AI tool failed."); }
        finally { setBusy(false); }
    }
    function removeProject(id: string) {
        const current = readStudio();
        save({ ...current, projects: current.projects.filter((item) => item.id !== id) });
    }
    function savePrompt() {
        if (!name.trim() || !promptText.trim()) return;
        const current = readStudio();
        const next = { id: editingPrompt || crypto.randomUUID(), title: name.trim(), text: promptText };
        if (save({ ...current, prompts: [next, ...current.prompts.filter((item) => item.id !== next.id)] })) {
            setName(""); setPromptText(""); setEditingPrompt("");
        }
    }
    function completeLesson() {
        const lesson = topic.trim() + " · " + level;
        if (!topic.trim()) return;
        const current = readStudio();
        if (save({ ...current, lessons: [...new Set([...current.lessons, lesson])] })) setNotice("Lesson marked complete.");
    }
    const totalInput = studio.activity.reduce((sum, item) => sum + (item.input || 0), 0);
    const totalOutput = studio.activity.reduce((sum, item) => sum + (item.output || 0), 0);
    const nodes = steps.split("\n").map((step) => step.trim()).filter(Boolean).slice(0, 30);
    return <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
        <DialogContent className="h-[92dvh] max-h-[1000px] w-[calc(100vw-1rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[20px] p-4 sm:max-w-[min(96vw,1440px)] sm:p-6">
            <DialogHeader className="border-b pb-4 pr-8">
                <p className="workspace-eyebrow">Workspace tools</p>
                <DialogTitle className="text-2xl font-semibold tracking-[-0.04em]">Developer Studio</DialogTitle>
                <DialogDescription>Project tools, learning, and reusable prompts. Studio data is stored in this browser.</DialogDescription>
            </DialogHeader>
            <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-3 md:grid-cols-[200px_minmax(0,1fr)] md:grid-rows-1 md:gap-5">
                <nav aria-label="Studio tools" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-y-auto">
                    {tabs.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => { setTab(id); setNotice(""); }}
                        aria-current={tab === id ? "page" : undefined}
                        className={(tab === id ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-accent") + " flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm"}>
                        <Icon className="size-4 shrink-0" /> {label}
                    </button>)}
                </nav>
                <div className="min-w-0 space-y-4 overflow-y-auto rounded-2xl border bg-card p-4 sm:p-5">
                    {tab === "projects" && <>
                        <h2 className="text-xl font-semibold">Projects</h2>
                        <div className="grid gap-3 lg:grid-cols-2">
                        <form className="space-y-2 rounded-xl border p-3" onSubmit={(event) => { event.preventDefault(); void generate(); }}>
                            <h3 className="font-medium">AI project generator</h3>
                            <p className="text-xs text-muted-foreground">Your description is sent to the configured AI model.</p>
                            <textarea aria-label="Project description" className={field} rows={3} maxLength={3000} placeholder="Describe a small project, language, and requirements…" value={description} onChange={(event) => setDescription(event.target.value)} />
                            <button type="submit" disabled={busy || !description.trim()} className={primary}>{busy ? "Working…" : "Generate with AI"}</button>
                        </form>
                        <form className="space-y-2 rounded-xl border p-3" onSubmit={(event) => { event.preventDefault(); void importRepo(); }}>
                            <h3 className="font-medium">Import a public GitHub repository</h3>
                            <input aria-label="GitHub repository" className={field} placeholder="owner/repository or GitHub URL" value={repo} onChange={(event) => setRepo(event.target.value)} />
                            <button type="submit" disabled={busy || !repo.trim()} className={secondary}>Import repository</button>
                            <p className="text-xs text-muted-foreground">Uses GitHub’s public API. Files load when opened.</p>
                        </form>
                        </div>
                        <form className="flex gap-2" onSubmit={(event) => {
                            event.preventDefault();
                            if (projectName.trim()) { addProject({ id: crypto.randomUUID(), name: projectName.trim().slice(0, 80), files: [] }); setProjectName(""); }
                        }}>
                            <input aria-label="New project name" className={field} placeholder="New local project name" value={projectName} maxLength={80} onChange={(event) => setProjectName(event.target.value)} />
                            <button type="submit" disabled={!projectName.trim()} className={secondary}>Create</button>
                        </form>
                        {studio.projects.map((item) => <button type="button" key={item.id} onClick={() => { setSelected(item.id); setTab("editor"); }} className="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm hover:bg-accent">
                            <span className="truncate">{item.name}</span><span className="shrink-0 text-xs text-muted-foreground">{item.files.length} files</span>
                        </button>)}
                    </>}
                    {tab === "editor" && <>
                        <h2 className="text-xl font-semibold">File explorer & editor</h2>
                        {project ? <>
                            <select aria-label="Studio project" className={field} value={project.id} onChange={(event) => setSelected(event.target.value)}>
                                {studio.projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </select>
                            <StudioEditor key={project.id} project={project} update={updateProject} ask={ask} />
                            <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">Remove project</summary>
                                <p className="my-2">This removes its local files and history from the studio.</p>
                                <button type="button" className={secondary} onClick={() => { removeProject(project.id); setSelected(""); setTab("projects"); }}>Confirm removal</button>
                            </details>
                        </> : <button type="button" className={secondary} onClick={() => setTab("projects")}>Create or import a project first</button>}
                    </>}
                    {tab === "prompts" && <>
                        <h2 className="text-xl font-semibold">Prompt library</h2>
                        <input aria-label="Search prompts" className={field} placeholder="Search prompts" value={query} onChange={(event) => setQuery(event.target.value)} />
                        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); savePrompt(); }}>
                            <input aria-label="Prompt title" className={field} placeholder="Prompt title" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
                            <textarea aria-label="Prompt text" className={field} placeholder="Reusable prompt" rows={3} value={promptText} maxLength={4000} onChange={(event) => setPromptText(event.target.value)} />
                            <button type="submit" disabled={!name.trim() || !promptText.trim()} className={primary}>{editingPrompt ? "Update prompt" : "Save prompt"}</button>
                            {editingPrompt && <button type="button" className={secondary} onClick={() => { setEditingPrompt(""); setName(""); setPromptText(""); }}>Cancel</button>}
                        </form>
                        {[...studio.prompts, ...starterPrompts].filter((item) => (item.title + item.text).toLowerCase().includes(query.toLowerCase())).map((item) =>
                            <div key={item.id} className="rounded-xl border p-3"><p className="font-medium">{item.title}</p><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.text}</p>
                                <div className="mt-2 flex flex-wrap gap-2"><button type="button" className={secondary} onClick={() => ask(item.text)}>Use in chat</button>
                                    {studio.prompts.some((p) => p.id === item.id) && <><button type="button" className={secondary} onClick={() => { setEditingPrompt(item.id); setName(item.title); setPromptText(item.text); }}>Edit</button>
                                        <button type="button" className={secondary} onClick={() => { const current = readStudio(); save({ ...current, prompts: current.prompts.filter((p) => p.id !== item.id) }); }}>Remove</button></>}
                                </div></div>)}
                    </>}
                    {(tab === "tutor" || tab === "interview") && <>
                        <h2 className="text-xl font-semibold">{tab === "tutor" ? "AI code tutor" : "Interview practice"}</h2>
                        <label className="block space-y-1 text-sm">Topic<input className={field} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. JavaScript closures" /></label>
                        <label className="block space-y-1 text-sm">Level<select className={field} value={level} onChange={(event) => setLevel(event.target.value)}>
                            {["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}
                        </select></label>
                        <button type="button" disabled={!topic.trim()} className={primary} onClick={() => ask(tab === "tutor"
                            ? "Teach me " + topic + " at " + level + " level. Explain one step at a time, then give me an exercise and wait for my answer."
                            : "Conduct a " + level + " coding interview on " + topic + ". Ask one question at a time and give feedback after each answer.", tab === "tutor" ? "learn" : "explain")}>Start in chat</button>
                        {tab === "tutor" && <><button type="button" disabled={!topic.trim()} className={secondary} onClick={completeLesson}>Mark lesson complete</button>
                            <h3 className="font-medium">Learning progress · {studio.lessons.length} completed</h3>
                            {studio.lessons.map((lesson) => <p key={lesson} className="text-sm text-muted-foreground">{lesson}</p>)}</>}
                    </>}
                    {tab === "visuals" && <>
                        <h2 className="text-xl font-semibold">Documentation generator</h2>
                        <textarea aria-label="Code to document" className={field + " font-mono"} rows={4} value={source} onChange={(event) => setSource(event.target.value)} placeholder="Paste code to document" />
                        <p className="text-xs text-muted-foreground">Generating sends the code to the configured AI model.</p>
                        <button type="button" disabled={busy || !source.trim()} className={primary} onClick={() => void assist("docs")}>Generate documentation</button>
                        {docs && <><div className="chat-prose max-h-80 overflow-auto rounded-xl border p-3 text-sm"><ReactMarkdown>{docs}</ReactMarkdown></div>
                            <button type="button" className={secondary} onClick={() => downloadBlob(new Blob([docs], { type: "text/markdown" }), "documentation.md")}>Download Markdown</button></>}
                        <h2 className="text-xl font-semibold">Flowchart builder</h2>
                        <textarea aria-label="Algorithm for flowchart" className={field + " font-mono"} rows={3} value={flowSource} onChange={(event) => setFlowSource(event.target.value)} placeholder="Paste an algorithm to generate steps" />
                        <button type="button" disabled={busy || !flowSource.trim()} className={primary} onClick={() => void assist("flow")}>Generate flowchart with AI</button>
                        <textarea aria-label="Flowchart steps" className={field} rows={4} value={steps} onChange={(event) => setSteps(event.target.value)} />
                        <p className="text-xs text-muted-foreground">Enter one step per line. Up to 30 steps are shown.</p>
                        <div className="flex flex-col items-center gap-1">{nodes.map((node, index) => <div key={index} className="flex flex-col items-center gap-1">
                            {index > 0 && <span aria-hidden="true" className="text-primary">↓</span>}
                            <div className="max-w-xs rounded-xl border border-primary/30 bg-secondary px-4 py-2 text-center text-sm text-secondary-foreground">{node}</div>
                        </div>)}</div>
                        <button type="button" className={secondary} onClick={() => ask("Explain the following algorithm and suggest improvements to its steps:\n" + steps)}>Discuss steps in chat</button>
                    </>}
                    {tab === "analytics" && <>
                        <h2 className="text-xl font-semibold">Workspace analytics</h2>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {[["Projects", studio.projects.length], ["Files", studio.projects.reduce((n, p) => n + p.files.length, 0)], ["Lessons", studio.lessons.length],
                                ["Activities", studio.activity.length], ["Input tokens", totalInput], ["Output tokens", totalOutput]].map(([label, value]) =>
                                <div key={label} className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></div>)}
                        </div>
                        <p className="text-xs text-muted-foreground">Counts cover activity recorded in this browser after this feature was added.</p>
                        {studio.activity.slice(0, 15).map((item, index) => <p key={index} className="flex justify-between gap-2 text-sm"><span>{item.kind}</span><span className="text-muted-foreground">{new Date(item.at).toLocaleDateString()}</span></p>)}
                    </>}
                    {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
                </div>
            </div>
        </DialogContent>
    </Dialog>;
}
