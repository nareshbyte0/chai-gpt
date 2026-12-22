"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Code2, GitCompareArrows, Play, Square, Terminal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { lineDiff, type DiffLine } from "@/lib/line-diff";
import { createPlaygroundWorker } from "@/lib/playground-runner";

type Tool = "playground" | "diff" | "learn";
type OpenTool = { tool: Tool; code?: string; language?: string };
const editor = "w-full resize-y rounded-xl border bg-background p-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const lessons = [
    { question: "Which array method creates a new array with transformed values?", options: ["map", "push", "find"], answer: 0, explanation: "map returns a new array containing each callback result." },
    { question: "What does an async function return?", options: ["A boolean", "A Promise", "A string"], answer: 1, explanation: "An async function always returns a Promise." },
    { question: "Which keyword declares a block-scoped binding that cannot be reassigned?", options: ["var", "let", "const"], answer: 2, explanation: "const prevents reassignment of the binding." },
];

export function CodeTools() {
    const [open, setOpen] = useState(false);
    const [tool, setTool] = useState<Tool>("playground");
    const [code, setCode] = useState('const numbers = [1, 2, 3];\nconsole.log(numbers.map(n => n * 2));');
    const [language, setLanguage] = useState<"javascript" | "typescript">("javascript");
    const [output, setOutput] = useState("");
    const [running, setRunning] = useState(false);
    const [before, setBefore] = useState("");
    const [after, setAfter] = useState("");
    const [diff, setDiff] = useState<DiffLine[] | null>(null);
    const [diffError, setDiffError] = useState("");
    const [lesson, setLesson] = useState(0);
    const [answers, setAnswers] = useState<number[]>([]);
    const workerRef = useRef<Worker | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const requestRef = useRef<AbortController | null>(null);

    function stop() {
        requestRef.current?.abort();
        requestRef.current = null;
        workerRef.current?.terminate();
        workerRef.current = null;
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = null;
        setRunning(false);
    }
    useEffect(() => {
        function openTool(event: Event) {
            const detail = (event as CustomEvent<OpenTool>).detail;
            if (!detail || !["playground", "diff", "learn"].includes(detail.tool)) return;
            setTool(detail.tool);
            if (detail.code !== undefined) {
                if (detail.tool === "playground") {
                    setCode(detail.code);
                    setLanguage(/^(ts|typescript)$/i.test(detail.language || "") ? "typescript" : "javascript");
                    setOutput("");
                }
                if (detail.tool === "diff") { setAfter(detail.code); setDiff(null); }
            }
            setOpen(true);
        }
        window.addEventListener("chaigpt:open-tool", openTool);
        return () => {
            window.removeEventListener("chaigpt:open-tool", openTool);
            requestRef.current?.abort();
            workerRef.current?.terminate();
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    async function run() {
        if (running) return;
        setRunning(true);
        setOutput("");
        const controller = new AbortController();
        requestRef.current = controller;
        try {
            let source = code;
            if (language === "typescript") {
                const response = await fetch("/api/transpile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), signal: controller.signal });
                const result = await response.json();
                if (!response.ok || result.error) throw new Error(result.error || "TypeScript could not be compiled.");
                source = result.code;
            }
            if (controller.signal.aborted) return;
            const worker = createPlaygroundWorker();
            workerRef.current = worker;
            worker.onmessage = (event: MessageEvent<{ type: string; text?: string }>) => {
                if (event.data.type === "log") setOutput((current) => (current + (current ? "\n" : "") + (event.data.text || "")).slice(0, 30000));
                if (event.data.type === "error") { setOutput((current) => current + "\nError: " + event.data.text); stop(); }
                if (event.data.type === "done") stop();
            };
            worker.onerror = (event) => { setOutput("Error: " + event.message); stop(); };
            timerRef.current = setTimeout(() => { setOutput((current) => current + "\nExecution timed out."); stop(); }, 3000);
            worker.postMessage(source);
        } catch (error) {
            if (!controller.signal.aborted) setOutput(error instanceof Error ? error.message : "Could not run code.");
            stop();
        }
    }
    function compare() {
        try { setDiff(lineDiff(before, after)); setDiffError(""); }
        catch (error) { setDiff(null); setDiffError(error instanceof Error ? error.message : "Could not compare code."); }
    }
    const currentLesson = lessons[lesson];
    return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) stop(); }}>
        <DialogTrigger render={<button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><Terminal className="size-4" /> Code tools</button>} />
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[20px] sm:max-w-2xl">
            <DialogHeader><DialogTitle>Code tools</DialogTitle><DialogDescription>Run examples, compare changes, or practice coding.</DialogDescription></DialogHeader>
            <div className="flex flex-wrap gap-2">
                {([["playground", "Playground", Code2], ["diff", "Diff viewer", GitCompareArrows], ["learn", "Learning mode", BookOpen]] as const).map(([id, label, Icon]) =>
                    <button type="button" key={id} onClick={() => { if (id !== "playground") stop(); setTool(id); }}
                        className={tool === id ? "flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-sm" : "flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm text-muted-foreground"}>
                        <Icon className="size-4" /> {label}
                    </button>)}
            </div>
            {tool === "playground" && <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <select aria-label="Playground language" value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="rounded-lg border bg-background px-2 py-1.5 text-sm">
                        <option value="javascript">JavaScript</option><option value="typescript">TypeScript</option>
                    </select>
                    <button type="button" onClick={() => running ? stop() : void run()} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground">
                        {running ? <Square className="size-4" /> : <Play className="size-4" />} {running ? "Stop" : "Run"}
                    </button>
                </div>
                <textarea aria-label="Playground code" className={editor} rows={8} value={code} maxLength={50000} onChange={(event) => setCode(event.target.value)} />
                <p className="text-xs text-muted-foreground">Use console.log or return a value. Examples run in a browser worker. TypeScript is compiled by the app.</p>
                <pre aria-label="Playground output" aria-live="polite" className="min-h-16 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border bg-muted p-3 text-xs">{output || "Output appears here."}</pre>
            </div>}
            {tool === "diff" && <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-sm">Original<textarea className={editor} rows={6} value={before} onChange={(event) => { setBefore(event.target.value); setDiff(null); }} /></label>
                    <label className="space-y-1 text-sm">Revised<textarea className={editor} rows={6} value={after} onChange={(event) => { setAfter(event.target.value); setDiff(null); }} /></label>
                </div>
                <button type="button" onClick={compare} className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground">Compare</button>
                {diffError && <p role="alert" className="text-sm text-destructive">{diffError}</p>}
                {diff && <pre className="max-h-64 overflow-auto rounded-xl border p-2 text-xs">{diff.map((line, index) =>
                    <div key={index} className={line.kind === "added" ? "bg-green-500/15 text-green-700 dark:text-green-300" : line.kind === "removed" ? "bg-red-500/15 text-red-700 dark:text-red-300" : ""}>
                        {line.kind === "added" ? "+ " : line.kind === "removed" ? "- " : "  "}{line.text}
                    </div>)}</pre>}
            </div>}
            {tool === "learn" && <div className="space-y-3">
                <p className="text-xs text-muted-foreground">Question {lesson + 1} of {lessons.length} · Score {answers.filter((answer, index) => answer === lessons[index].answer).length}/{answers.length}</p>
                <p className="font-medium">{currentLesson.question}</p>
                {currentLesson.options.map((option, index) => <button type="button" key={option} disabled={answers[lesson] !== undefined}
                    onClick={() => setAnswers((previous) => [...previous, index])}
                    className="block w-full rounded-xl border px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-70">{option}</button>)}
                {answers[lesson] !== undefined && <><p role="status" className="text-sm">{answers[lesson] === currentLesson.answer ? "Correct. " : "Not quite. "}{currentLesson.explanation}</p>
                    <button type="button" className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground" onClick={() => {
                        if (lesson < lessons.length - 1) setLesson(lesson + 1);
                        else { setLesson(0); setAnswers([]); }
                    }}>{lesson < lessons.length - 1 ? "Next question" : "Restart quiz"}</button></>}
            </div>}
        </DialogContent>
    </Dialog>;
}
