import type { StudioFile, StudioProject } from "./studio-store";
import { validStudioPath } from "./studio-store";

export function parseGitHubRepo(input: string): string | null {
    const match = input.trim().match(/^(?:https:\/\/github\.com\/)?([a-zA-Z0-9-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git)?\/?$/);
    if (!match || match[2] === "." || match[2] === "..") return null;
    return match[1] + "/" + match[2];
}
export type GitTreeEntry = { path: string; type: string; sha: string; size?: number };
export function repositoryFiles(tree: GitTreeEntry[]): StudioFile[] {
    return tree.filter((entry) => entry.type === "blob" && entry.size !== undefined && entry.size <= 65536 &&
        validStudioPath(entry.path) && /\.(tsx?|jsx?|py|java|go|rs|c|cpp|cs|html|css|json|md|sql|rb|php|swift|kt|ya?ml|toml)$/i.test(entry.path))
        .slice(0, 1000).map((entry) => ({ path: entry.path, sha: entry.sha, revisions: [] }));
}
async function github(path: string) {
    const response = await fetch("https://api.github.com/" + path, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(response.status === 403 ? "GitHub API rate limit reached. Try again later." : "GitHub could not load this public repository.");
    return response.json();
}
export async function importRepository(input: string): Promise<{ project: StudioProject; truncated: boolean }> {
    const repo = parseGitHubRepo(input);
    if (!repo) throw new Error("Enter a GitHub repository URL or owner/repository.");
    const metadata = await github("repos/" + repo);
    if (metadata.private || typeof metadata.default_branch !== "string") throw new Error("Only public repositories are supported.");
    const tree = await github("repos/" + repo + "/git/trees/" + encodeURIComponent(metadata.default_branch) + "?recursive=1");
    if (!Array.isArray(tree.tree)) throw new Error("GitHub returned an unreadable file tree.");
    return { project: { id: crypto.randomUUID(), name: repo, repository: repo, files: repositoryFiles(tree.tree) }, truncated: Boolean(tree.truncated) || tree.tree.length > 1000 };
}
export async function loadRepositoryFile(repo: string, sha: string) {
    if (!parseGitHubRepo(repo) || !/^[a-f0-9]{40}$/i.test(sha)) throw new Error("Invalid repository file.");
    const blob = await github("repos/" + repo + "/git/blobs/" + sha);
    if (blob.encoding !== "base64" || typeof blob.content !== "string") throw new Error("Could not read this file.");
    return new TextDecoder().decode(Uint8Array.from(atob(blob.content.replace(/\s/g, "")), (char) => char.charCodeAt(0)));
}
