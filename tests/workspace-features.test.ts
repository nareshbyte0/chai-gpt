import { test } from "node:test";
import assert from "node:assert/strict";
import { lineDiff } from "../lib/line-diff";
import { assignProject, projectContext, readWorkspace, togglePinned, writeWorkspace } from "../lib/workspace-preferences";
import { availableModels } from "../lib/available-models";
import { normalizeBotPreferences, buildBotSystemPrompt } from "../lib/bot-preferences";
import { POST as transpile } from "../app/api/transpile/route";

test("line comparison preserves unchanged lines and identifies edits", () => {
    assert.deepEqual(lineDiff("a\nb\nc", "a\nx\nc"), [
        { kind: "same", text: "a" }, { kind: "removed", text: "b" },
        { kind: "added", text: "x" }, { kind: "same", text: "c" },
    ]);
    assert.throws(() => lineDiff("x\n".repeat(301), ""), /300 lines/);
});

test("project assignments, context, and pins persist in browser storage", () => {
    const storage = new Map<string, string>();
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "window", { configurable: true, value: new EventTarget() });
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
    } });
    try {
        writeWorkspace({ projects: [{ id: "p1", name: "Demo", context: "Use TypeScript" }], assignments: {}, pinned: [], model: "" });
        assignProject("chat1", "p1");
        assert.equal(projectContext("chat1"), "Use TypeScript");
        togglePinned("chat1");
        assert.deepEqual(readWorkspace().pinned, ["chat1"]);
        togglePinned("chat1");
        assignProject("chat1", "");
        assert.equal(projectContext("chat1"), "");
        assert.deepEqual(readWorkspace().pinned, []);
    } finally {
        if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow); else Reflect.deleteProperty(globalThis, "window");
        if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage); else Reflect.deleteProperty(globalThis, "localStorage");
    }
});

test("review and learning modes produce the corresponding instructions", () => {
    assert.match(buildBotSystemPrompt(normalizeBotPreferences({ mode: "review" })), /readability/);
    assert.match(buildBotSystemPrompt(normalizeBotPreferences({ mode: "learn" })), /exercise or quiz/);
    assert.equal(normalizeBotPreferences({ mode: "unknown" }).mode, "general");
});

test("configured models include the default and deduplicate alternatives", () => {
    const previousModel = process.env.OPENAI_MODEL;
    const previousModels = process.env.OPENAI_MODELS;
    try {
        process.env.OPENAI_MODEL = "primary";
        process.env.OPENAI_MODELS = "primary, alternative, alternative";
        assert.deepEqual(availableModels(), ["primary", "alternative"]);
    } finally {
        if (previousModel === undefined) delete process.env.OPENAI_MODEL; else process.env.OPENAI_MODEL = previousModel;
        if (previousModels === undefined) delete process.env.OPENAI_MODELS; else process.env.OPENAI_MODELS = previousModels;
    }
});

test("TypeScript playground compiles types and reports invalid input", async () => {
    const request = (code: unknown) => new Request("http://localhost/api/transpile", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }),
    });
    const response = await transpile(request("const count: number = 4; console.log(count);"));
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.match(result.code, /const count = 4/);
    assert.doesNotMatch(result.code, /: number/);
    assert.equal((await transpile(request(42))).status, 400);
    assert.ok((await (await transpile(request("const = ;"))).json()).error);
});
