import { test } from "node:test";
import assert from "node:assert/strict";
import { AiCapacity } from "../lib/ai-capacity";
import { recentChatContext } from "../lib/chat-context";
import { chatEventResponse, type ChatEvent } from "../lib/chat-stream";
import { isClearCodingRequest, isStandaloneProgrammingTerm, isCodingQuestion } from "../lib/coding-scope";
import { readStudio, recordActivity, writeStudio } from "../lib/studio-store";
import { GET as health } from "../app/api/health/route";

test("capacity queues in order, rejects overflow and releases only once", async () => {
    const capacity = new AiCapacity(1, 2, 1000);
    const first = await capacity.acquire();
    assert.ok(first);
    const second = capacity.acquire();
    const third = capacity.acquire();
    assert.equal(await capacity.acquire(), null);
    first();
    first();
    const releaseSecond = await second;
    assert.ok(releaseSecond);
    releaseSecond();
    const releaseThird = await third;
    assert.ok(releaseThird);
    releaseThird();
    const final = await capacity.acquire();
    assert.ok(final);
    final();
});

test("queued requests can cancel or time out", async () => {
    const capacity = new AiCapacity(1, 2, 15);
    const first = await capacity.acquire();
    assert.ok(first);
    const controller = new AbortController();
    const pending = capacity.acquire(controller.signal);
    controller.abort();
    assert.equal(await pending, null);
    assert.equal(await capacity.acquire(), null);
    first();
    assert.equal(await capacity.acquire(controller.signal), null);
});

test("200 simultaneous requests stay within the configured capacity", async () => {
    const capacity = new AiCapacity(8, 200, 5000);
    let active = 0, peak = 0, completed = 0;
    await Promise.all(Array.from({ length: 200 }, async () => {
        const release = await capacity.acquire();
        assert.ok(release);
        active++;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 1));
        active--;
        completed++;
        release();
    }));
    assert.equal(peak, 8);
    assert.equal(completed, 200);
});

test("chat context keeps recent messages within both limits", () => {
    const messages = Array.from({ length: 20 }, (_, i) => ({ role: "user", content: String(i).repeat(10) }));
    const context = recentChatContext(messages, 3, 25);
    assert.equal(context.length, 2);
    assert.equal(context.map((m) => m.content.length).reduce((a, b) => a + b, 0), 25);
    assert.deepEqual(context.at(-1), messages.at(-1));
    assert.equal(recentChatContext([{ role: "user", content: "abcdef" }], 12, 3)[0].content, "def");
});

test("coding terms and explicit requests take the fast path", async () => {
    assert.equal(isStandaloneProgrammingTerm(" Array? "), true);
    assert.equal(isStandaloneProgrammingTerm("Virat Kohli"), false);
    assert.equal(isClearCodingRequest("Explain a JavaScript array"), true);
    assert.equal(isClearCodingRequest("Who is Virat Kohli?"), false);
    assert.equal(await isCodingQuestion("unused", [{ role: "user", content: "array" }]), true);
    assert.equal(await isCodingQuestion("unused", []), false);
});

test("chat stream emits events and closes on cancellation", async () => {
    let cancelled = false, closed = false;
    async function* events(): AsyncGenerator<ChatEvent> {
        try { yield { type: "text", text: "hello" }; yield { type: "text", text: "world" }; }
        finally { closed = true; }
    }
    const reader = chatEventResponse(events(), () => { cancelled = true; }).body!.getReader();
    const first = await reader.read();
    assert.match(new TextDecoder().decode(first.value), /hello/);
    await reader.cancel();
    assert.equal(cancelled, true);
    assert.equal(closed, true);
    assert.match(await chatEventResponse(events()).text(), /world/);
});

test("activity stays separate from project storage and preserves legacy data", () => {
    const storage = new Map<string, string>();
    const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
    const oldStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "window", { configurable: true, value: new EventTarget() });
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
    } });
    try {
        const key = "chaigpt:developer-studio";
        storage.set(key, JSON.stringify({ projects: [], prompts: [], lessons: [], activity: [{ kind: "old", at: "yesterday" }] }));
        recordActivity("chat", 5, 10);
        assert.deepEqual(readStudio().activity.map((a) => a.kind), ["chat", "old"]);
        writeStudio({ ...readStudio(), projects: [{ id: "p", name: "Demo", files: [] }] });
        const savedProject = storage.get(key);
        recordActivity("chat");
        assert.equal(storage.get(key), savedProject);
        assert.equal(readStudio().projects[0].name, "Demo");
    } finally {
        if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow); else Reflect.deleteProperty(globalThis, "window");
        if (oldStorage) Object.defineProperty(globalThis, "localStorage", oldStorage); else Reflect.deleteProperty(globalThis, "localStorage");
    }
});

test("liveness responds without a database connection", async () => {
    const response = health();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
});
