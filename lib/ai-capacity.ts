type Release = () => void;
type Waiter = { grant: () => void };

// Per-process capacity with a bounded, FIFO wait queue.
export class AiCapacity {
    private active = 0;
    private waiting: Waiter[] = [];
    constructor(private limit: number, private maxWaiting: number, private waitMs: number) {}

    acquire(signal?: AbortSignal): Promise<Release | null> {
        if (signal?.aborted) return Promise.resolve(null);
        if (this.active < this.limit) return Promise.resolve(this.take());
        if (this.waiting.length >= this.maxWaiting) return Promise.resolve(null);
        return new Promise((resolve) => {
            const cleanup = () => {
                clearTimeout(timer);
                signal?.removeEventListener("abort", cancel);
                this.waiting = this.waiting.filter((item) => item !== waiter);
            };
            const cancel = () => { cleanup(); resolve(null); };
            const waiter: Waiter = { grant: () => { cleanup(); resolve(this.take()); } };
            const timer = setTimeout(cancel, this.waitMs);
            signal?.addEventListener("abort", cancel, { once: true });
            this.waiting.push(waiter);
        });
    }
    private take(): Release {
        this.active++;
        let released = false;
        return () => {
            if (released) return;
            released = true;
            this.active--;
            this.waiting[0]?.grant();
        };
    }
}

function setting(value: string | undefined, fallback: number, max: number) {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 && n <= max ? n : fallback;
}
const globalCapacity = globalThis as typeof globalThis & { __chaiAiCapacity?: AiCapacity };
export const aiCapacity = globalCapacity.__chaiAiCapacity ??= new AiCapacity(
    setting(process.env.AI_MAX_CONCURRENT, 24, 1000),
    setting(process.env.AI_MAX_WAITING, 48, 5000),
    1500,
);

export function aiBusyResponse() {
    return Response.json({ error: "AI is busy. Please try again shortly." }, { status: 429, headers: { "Retry-After": "2" } });
}
