export type SavedSnippet = { id: string; code: string; language: string; createdAt: string; title?: string };
const key = "chaigpt:saved-snippets";

export function readSnippets(): SavedSnippet[] {
    try {
        const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value.filter((item): item is SavedSnippet =>
            item && typeof item.id === "string" && typeof item.code === "string" &&
            typeof item.language === "string" && typeof item.createdAt === "string") : [];
    } catch {
        return [];
    }
}

export function writeSnippets(snippets: SavedSnippet[]) {
    localStorage.setItem(key, JSON.stringify(snippets.slice(0, 100)));
    window.dispatchEvent(new Event("chaigpt:snippets-changed"));
}

export function saveSnippet(code: string, language: string) {
    const snippets = readSnippets();
    if (snippets.some((snippet) => snippet.code === code && snippet.language === language)) return;
    writeSnippets([{ id: crypto.randomUUID(), code, language, createdAt: new Date().toISOString() }, ...snippets]);
}
