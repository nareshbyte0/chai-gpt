export type Revision = { content: string; at: string };
export type StudioFile = { path: string; content?: string; sha?: string; revisions: Revision[] };
export type StudioProject = { id: string; name: string; repository?: string; files: StudioFile[] };
export type StudioPrompt = { id: string; title: string; text: string };
export type Activity = { kind: string; at: string; input?: number; output?: number };
export type Studio = { projects: StudioProject[]; prompts: StudioPrompt[]; lessons: string[]; activity: Activity[] };
const empty: Studio = { projects: [], prompts: [], lessons: [], activity: [] };
const key = "chaigpt:developer-studio";
const activityKey = "chaigpt:studio-activity";

function readActivity(fallback: Activity[] = []): Activity[] {
    try {
        const stored = localStorage.getItem(activityKey);
        const value = stored ? JSON.parse(stored) : fallback;
        return Array.isArray(value) ? value : [];
    } catch { return fallback; }
}

export function readStudio(): Studio {
    if (typeof window === "undefined") return empty;
    try {
        const data = JSON.parse(localStorage.getItem(key) || "null");
        if (!data || typeof data !== "object") return { ...empty, activity: readActivity() };
        return {
            projects: Array.isArray(data.projects) ? data.projects : [],
            prompts: Array.isArray(data.prompts) ? data.prompts : [],
            lessons: Array.isArray(data.lessons) ? data.lessons : [],
            activity: readActivity(Array.isArray(data.activity) ? data.activity : []),
        };
    } catch { return empty; }
}
export function writeStudio(studio: Studio) {
    const { activity, ...content } = studio;
    localStorage.setItem(key, JSON.stringify(content));
    if (localStorage.getItem(activityKey) === null) localStorage.setItem(activityKey, JSON.stringify(activity.slice(0, 500)));
    window.dispatchEvent(new Event("chaigpt:studio-changed"));
}
export function recordActivity(kind: string, input?: number, output?: number) {
    // Keep chat usage writes independent of potentially large project files.
    const existing = localStorage.getItem(activityKey) === null ? readStudio().activity : readActivity();
    localStorage.setItem(activityKey, JSON.stringify([{ kind, at: new Date().toISOString(), input, output }, ...existing].slice(0, 500)));
    window.dispatchEvent(new Event("chaigpt:studio-changed"));
}
export function subscribeStudio(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener("chaigpt:studio-changed", callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener("chaigpt:studio-changed", callback);
    };
}
export const studioSnapshot = () => JSON.stringify(readStudio());
export const studioServerSnapshot = () => JSON.stringify(empty);

export function reviseFile(file: StudioFile, content: string): StudioFile {
    if (file.content === content) return file;
    return { ...file, content, revisions: [{ content, at: new Date().toISOString() }, ...file.revisions].slice(0, 20) };
}
export function validStudioPath(path: string) {
    return path.length > 0 && path.length <= 200 && !path.includes("\\") &&
        path.split("/").every((part) => part.length > 0 && part !== "." && part !== ".." && !/[\u0000-\u001f:]/.test(part));
}
