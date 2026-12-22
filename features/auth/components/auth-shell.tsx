import Link from "next/link";
import { ChaiBrand } from "@/features/conversation/components/chai-brand";
import { ModeToggle } from "@/components/ui/mode-toggle";

export function AuthShell({ children }: { children: React.ReactNode }) {
    return <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between border-b bg-sidebar px-5 py-4 md:px-8">
            <ChaiBrand />
            <div className="flex items-center gap-3">
                <Link href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground">Explore ChaiGPT</Link>
                <ModeToggle />
            </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-10">
            <div className="w-full max-w-md rounded-[24px] border bg-card p-6 shadow-sm md:p-8">{children}</div>
        </main>
    </div>;
}
