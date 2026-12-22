export type ResponseUsage = { inputTokens: number | undefined; outputTokens: number | undefined };
export type ChatEvent = { type: "text"; text: string } | { type: "usage"; usage: ResponseUsage };

export function chatEventResponse(events: AsyncIterable<ChatEvent>, onCancel?: () => void) {
    const encoder = new TextEncoder();
    const iterator = events[Symbol.asyncIterator]();
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
            try {
                const next = await iterator.next();
                if (cancelled) return;
                if (next.done) controller.close();
                else controller.enqueue(encoder.encode(JSON.stringify(next.value) + "\n"));
            } catch (error) {
                if (!cancelled) controller.error(error);
            }
        },
        async cancel() {
            cancelled = true;
            onCancel?.();
            await iterator.return?.();
        },
    });
    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
