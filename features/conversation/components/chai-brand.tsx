import Link from "next/link";

export function ChaiMark({ className = "" }: { className?: string }) {
    return (
        <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground ${className}`}>
            <svg viewBox="0 0 32 32" fill="none" className="size-[65%]" aria-hidden="true">
                <path d="M7 13h16v5a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7v-5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                <path d="M23 14h2a3 3 0 0 1 0 6h-2M12 9l3-4m2 4 3-4M5 27h22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
        </span>
    );
}

export function ChaiBrand({ onNavigate }: { onNavigate?: () => void }) {
    return (
        <Link href="/" onClick={onNavigate} className="inline-flex items-center gap-2.5 rounded-lg font-semibold tracking-tight" aria-label="ChaiGPT home">
            <ChaiMark />
            <span className="text-[19px] font-semibold tracking-[-0.055em]">ChaiGPT</span>
        </Link>
    );
}
