export type Project = { id: string; name: string; context: string };
export type Workspace = {
    projects: Project[];
    assignments: Record<string, string>;
    pinned: string[];
    model: string;
};
const key = "chaigpt:workspace";
const empty: Workspace = { projects: [], assignments: {}, pinned: [], model: "" };

export function readWorkspace(): Workspace {
    if (typeof window === "undefined") return empty;
    try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        if (!value || typeof value !== "object") return empty;
        return {
            projects: Array.isArray(value.projects) ? value.projects.filter((p: Project) => p && typeof p.id === "string" && typeof p.name === "string" && typeof p.context === "string") : [],
            assignments: value.assignments && typeof value.assignments === "object" ? value.assignments : {},
            pinned: Array.isArray(value.pinned) ? value.pinned.filter((id: unknown) => typeof id === "string") : [],
            model: typeof value.model === "string" ? value.model : "",
        };
    } catch { return empty; }
}

export function writeWorkspace(workspace: Workspace) {
    localStorage.setItem(key, JSON.stringify(workspace));
    window.dispatchEvent(new Event("chaigpt:workspace-changed"));
}

export function subscribeWorkspace(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener("chaigpt:workspace-changed", callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener("chaigpt:workspace-changed", callback);
    };
}
export const workspaceSnapshot = () => JSON.stringify(readWorkspace());
export const workspaceServerSnapshot = () => JSON.stringify(empty);

export function togglePinned(id: string) {
    const workspace = readWorkspace();
    writeWorkspace({ ...workspace, pinned: workspace.pinned.includes(id) ? workspace.pinned.filter((item) => item !== id) : [...workspace.pinned, id] });
}
export function assignProject(conversationId: string, projectId: string) {
    const workspace = readWorkspace();
    const assignments = { ...workspace.assignments };
    if (projectId && workspace.projects.some((project) => project.id === projectId)) assignments[conversationId] = projectId;
    else delete assignments[conversationId];
    writeWorkspace({ ...workspace, assignments });
}
export function projectContext(conversationId: string) {
    const workspace = readWorkspace();
    return workspace.projects.find((project) => project.id === workspace.assignments[conversationId])?.context || "";
}
