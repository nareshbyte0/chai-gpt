import { test } from "node:test";
import assert from "node:assert/strict";
import { codingModes, normalizeBotPreferences, buildBotSystemPrompt, readBotPreferences, saveBotPreferences } from "../lib/bot-preferences";
import { readSnippets, saveSnippet, writeSnippets } from "../lib/saved-snippets";

test("all coding modes generate prompts and preferences persist", () => {
    const storage = new Map<string, string>();
    const original = Object.getOwnPropertyDescriptor(globalThis, "window");
    const windowStub = Object.assign(new EventTarget(), { localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
    } });
    Object.defineProperty(globalThis, "window", { configurable: true, value: windowStub });
    try {
        for (const mode of codingModes) {
            const preferences = normalizeBotPreferences({ mode, language: "Hindi", length: "balanced", stack: "TypeScript" });
            saveBotPreferences(preferences);
            assert.deepEqual(readBotPreferences(), preferences);
            assert.match(buildBotSystemPrompt(preferences), /Respond in Hindi/);
        }
        assert.equal(normalizeBotPreferences({ instructions: "x".repeat(2000) }).instructions.length, 1200);
    } finally {
        if (original) Object.defineProperty(globalThis, "window", original); else Reflect.deleteProperty(globalThis, "window");
    }
});

test("snippets deduplicate, retain edits and cap the collection", () => {
    const storage = new Map<string, string>();
    const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const oldStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "window", { configurable: true, value: new EventTarget() });
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
    } });
    try {
        saveSnippet("const x = 1", "ts");
        saveSnippet("const x = 1", "ts");
        assert.equal(readSnippets().length, 1);
        writeSnippets(Array.from({ length: 110 }, (_, i) => ({ id: String(i), code: String(i), language: "ts", createdAt: "today" })));
        assert.equal(readSnippets().length, 100);
        writeSnippets([{ ...readSnippets()[0], code: "edited" }]);
        assert.equal(readSnippets()[0].code, "edited");
    } finally {
        if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow); else Reflect.deleteProperty(globalThis, "window");
        if (oldStorage) Object.defineProperty(globalThis, "localStorage", oldStorage); else Reflect.deleteProperty(globalThis, "localStorage");
    }
});
