import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGitHubRepo, repositoryFiles, importRepository, loadRepositoryFile } from "../lib/github-import";
import { parseGeneratedProject, projectZip } from "../lib/studio-projects";
import { parseFlowSteps } from "../lib/studio-assist";
import { reviseFile, validStudioPath } from "../lib/studio-store";

test("repository URLs and file trees are converted to studio files", () => {
    assert.equal(parseGitHubRepo("https://github.com/octocat/Hello-World.git"), "octocat/Hello-World");
    assert.equal(parseGitHubRepo("octocat/Hello-World"), "octocat/Hello-World");
    assert.equal(parseGitHubRepo("https://example.com/a/b"), null);
    assert.deepEqual(repositoryFiles([
        { path: "src/app.ts", type: "blob", sha: "a", size: 12 },
        { path: "image.png", type: "blob", sha: "b", size: 12 },
        { path: "large.py", type: "blob", sha: "c", size: 70000 },
        { path: "src", type: "tree", sha: "d" },
    ]), [{ path: "src/app.ts", sha: "a", revisions: [] }]);
});

test("public repository import and lazy file loading", async () => {
    const original = globalThis.fetch;
    const sha = "a".repeat(40);
    globalThis.fetch = (async (url: string | URL | Request) => {
        const path = String(url);
        const data = path.includes("/git/trees/") ? { tree: [{ path: "index.js", type: "blob", sha, size: 9 }] }
            : path.includes("/git/blobs/") ? { encoding: "base64", content: btoa("hello();") }
            : { private: false, default_branch: "main" };
        return Response.json(data);
    }) as typeof fetch;
    try {
        const { project } = await importRepository("octocat/demo");
        assert.equal(project.repository, "octocat/demo");
        assert.equal(project.files[0].path, "index.js");
        assert.equal(await loadRepositoryFile("octocat/demo", sha), "hello();");
    } finally { globalThis.fetch = original; }
});

test("generated files, revisions, and flowchart steps are validated", () => {
    const project = parseGeneratedProject('{"name":"Demo","files":[{"path":"src/main.ts","content":"const n = 1;"}]}');
    assert.equal(project.files[0].revisions.length, 1);
    const revised = reviseFile(project.files[0], "const n = 2;");
    assert.equal(revised.revisions.length, 2);
    assert.equal(revised.revisions[1].content, "const n = 1;");
    assert.equal(validStudioPath("../file.ts"), false);
    assert.throws(() => parseGeneratedProject('{"name":"Demo","files":[{"path":"../x","content":"x"}]}'));
    assert.deepEqual(parseFlowSteps('["Start","Read input","Finish"]'), ["Start", "Read input", "Finish"]);
    assert.throws(() => parseFlowSteps('{"steps":[]}'));
});

test("ZIP export contains a valid stored file and central directory", async () => {
    const zip = projectZip([{ path: "hello.txt", content: "123456789" }]);
    const bytes = await zip.arrayBuffer(), view = new DataView(bytes);
    assert.equal(view.getUint32(0, true), 0x04034b50);
    assert.equal(view.getUint32(14, true), 0xcbf43926);
    assert.equal(view.getUint32(bytes.byteLength - 22, true), 0x06054b50);
    const directoryOffset = view.getUint32(bytes.byteLength - 6, true);
    assert.equal(view.getUint32(directoryOffset, true), 0x02014b50);
    assert.throws(() => projectZip([{ path: "../x", content: "" }]));
});
