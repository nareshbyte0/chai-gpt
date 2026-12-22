// This function is serialized into a worker and must remain self-contained.
function workerMain() {
    const scope = self as unknown as {
        onmessage: (event: MessageEvent<string>) => void;
        postMessage: (value: unknown) => void;
    };
    scope.onmessage = async (event) => {
        function format(value: unknown): string {
            if (typeof value === "string") return value;
            try { return JSON.stringify(value) ?? String(value); }
            catch { return String(value); }
        }
        const output = (...values: unknown[]) => scope.postMessage({ type: "log", text: values.map(format).join(" ") });
        const console = { log: output, info: output, warn: output, error: output };
        try {
            const execute = new Function("console", "return (async () => {\n" + event.data + "\n})()");
            const result = await execute(console);
            if (result !== undefined) output(result);
            scope.postMessage({ type: "done" });
        } catch (error) {
            scope.postMessage({ type: "error", text: error instanceof Error ? error.message : String(error) });
        }
    };
}

export function createPlaygroundWorker() {
    const source = "(" + workerMain.toString() + ")()";
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    try { return new Worker(url); }
    finally { URL.revokeObjectURL(url); }
}
