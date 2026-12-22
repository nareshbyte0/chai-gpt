"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Wrench } from "lucide-react";

const Studio = dynamic(() => import("./developer-studio").then((module) => module.DeveloperStudio), { ssr: false });

export function StudioLauncher({ onNavigate }: { onNavigate?: () => void }) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    function close() {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus());
    }
    return <>
        <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
            <Wrench className="size-4" /> Developer studio
        </button>
        {open && <Studio onClose={close} onNavigate={onNavigate} />}
    </>;
}
