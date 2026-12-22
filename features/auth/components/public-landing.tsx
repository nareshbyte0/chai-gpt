import Link from "next/link";
import { ArrowRight, BookOpen, Braces, Check, Code2, FileCode2, FolderOpen, GitBranch, GitCompareArrows, Pencil, Sparkles, Terminal } from "lucide-react";
import { ChaiBrand } from "@/features/conversation/components/chai-brand";
import { ModeToggle } from "@/components/ui/mode-toggle";

const features = [
    { icon: Sparkles, title: "Coding assistant", text: "Ask questions, explain concepts, write code, and get help with everyday programming tasks." },
    { icon: Terminal, title: "Code playground", text: "Try JavaScript and TypeScript examples and see their output in the workspace." },
    { icon: GitCompareArrows, title: "Diff viewer", text: "Compare two versions of code and spot added or removed lines." },
    { icon: FolderOpen, title: "Project workspace", text: "Group chats by project, pin important conversations, and keep project context close." },
    { icon: FileCode2, title: "Saved snippets", text: "Collect reusable code blocks, search your library, and insert snippets into a chat." },
    { icon: BookOpen, title: "Learning mode", text: "Practice programming with short quizzes and guided explanations." },
    { icon: Sparkles, title: "AI project generator", text: "Describe a starter project, then edit and export its generated files." },
    { icon: GitBranch, title: "GitHub import", text: "Browse files from a public GitHub repository in the developer studio." },
    { icon: Pencil, title: "Developer studio", text: "Edit code, compare versions, generate documentation, and build flowcharts." },
];

function WorkspacePreview() {
    return <div aria-hidden="true" className="relative mx-auto w-full max-w-[560px] px-1 py-6 sm:px-5">
        <div className="relative overflow-hidden rounded-[22px] border border-primary/25 bg-card shadow-[0_24px_70px_-24px_rgba(28,70,44,0.35)]">
            <div className="flex items-center justify-between border-b bg-muted/70 px-4 py-3">
                <div className="flex gap-1.5">
                    <span className="size-2.5 rounded-full bg-primary/75" /><span className="size-2.5 rounded-full bg-primary/45" /><span className="size-2.5 rounded-full bg-primary/25" />
                </div>
                <span className="font-mono text-[10px] tracking-wider text-muted-foreground">WORKSPACE PREVIEW</span>
                <Braces className="size-4 text-muted-foreground" />
            </div>
            <div className="space-y-4 p-4 sm:p-6">
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-secondary px-4 py-3 text-sm leading-6 text-secondary-foreground">
                    Write a TypeScript function to double a number.
                </div>
                <div className="flex items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                        <p className="mb-2 text-sm font-semibold">ChaiGPT</p>
                        <div className="overflow-hidden rounded-xl border bg-background">
                            <div className="flex items-center justify-between border-b px-3 py-2">
                                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Code2 className="size-3.5" /> TypeScript</span>
                                <span className="flex items-center gap-1 text-xs text-primary"><Check className="size-3.5" /> Ready</span>
                            </div>
                            <pre className="overflow-hidden px-3 py-3 font-mono text-[10px] leading-5 text-foreground sm:text-xs"><span className="text-primary">const</span>{" double = (n: number) => {\n  "}<span className="text-primary">return</span>{" n * 2;\n};"}</pre>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                            <span className="rounded-full border px-2.5 py-1">Run code</span><span className="rounded-full border px-2.5 py-1">Compare</span><span className="rounded-full border px-2.5 py-1">Save</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>;
}

export function PublicLanding({ signInHref }: { signInHref: string }) {
    return <div className="min-h-dvh bg-background">
        <header className="border-b bg-background">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
                <ChaiBrand />
                <nav aria-label="Public navigation" className="flex items-center gap-2 sm:gap-4">
                    <a href="#features" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline">Features</a>
                    <ModeToggle />
                    <Link href={signInHref} className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent">Sign in</Link>
                    <Link href="/sign-up" className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 sm:px-4">Create account</Link>
                </nav>
            </div>
        </header>
        <main>
            <section className="relative overflow-hidden border-b">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />
                <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 sm:px-8 md:py-20 min-[700px]:grid-cols-[1fr_1fr] lg:gap-12 lg:py-24">
                    <div>
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-secondary px-3 py-1.5 text-xs font-semibold tracking-wide text-secondary-foreground">
                            <Sparkles className="size-3.5 text-primary" /> AI CODING WORKSPACE
                        </div>
                        <h1 className="max-w-2xl text-[clamp(2.6rem,5.5vw,5rem)] leading-[1.04] font-semibold tracking-[-0.055em]">
                            Code, learn, and build <span className="text-primary">with ChaiGPT.</span>
                        </h1>
                        <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
                            Your AI workspace for writing code, exploring concepts, running examples, and organizing projects in one place.
                        </p>
                        <div className="mt-7 flex flex-wrap items-center gap-3">
                            <Link href={signInHref} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90">
                                Sign in to use ChaiGPT <ArrowRight className="size-4" />
                            </Link>
                            <a href="#features" className="rounded-xl border bg-card px-5 py-3 text-sm font-semibold hover:bg-accent">Explore features</a>
                        </div>
                        <p className="mt-4 text-xs text-muted-foreground">New here? <Link href="/sign-up" className="font-medium text-primary underline underline-offset-4">Create an account</Link> to save your chats.</p>
                    </div>
                    <WorkspacePreview />
                </div>
            </section>
            <section id="features" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-14 sm:px-8 md:py-20">
                <div className="mb-8 max-w-2xl">
                    <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-primary">FEATURES</p>
                    <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tools for your coding workflow</h2>
                    <p className="mt-3 text-base leading-7 text-muted-foreground">From a first question to a reusable solution, keep your coding tools together.</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    {features.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-[22px] border bg-card p-5 transition-colors hover:border-primary/40 sm:p-6">
                        <span className="mb-5 inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary"><Icon className="size-5" /></span>
                        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                    </article>)}
                </div>
            </section>
            <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-5 rounded-[24px] border border-primary/20 bg-secondary px-6 py-7 sm:px-9">
                    <div><h2 className="text-2xl font-semibold tracking-tight text-secondary-foreground">Ready to start coding?</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Sign in to open your workspace and continue your conversations.</p></div>
                    <Link href={signInHref} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">Sign in <ArrowRight className="size-4" /></Link>
                </div>
            </section>
        </main>
        <footer className="border-t">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-muted-foreground sm:px-8">
                <span>ChaiGPT · AI coding workspace</span><a href="#features" className="hover:text-foreground">Explore features</a>
            </div>
        </footer>
    </div>;
}
