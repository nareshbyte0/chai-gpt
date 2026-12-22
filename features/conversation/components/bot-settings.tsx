"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
    answerLanguages, defaultBotPreferences, readBotPreferences, saveBotPreferences, type BotPreferences,
} from "@/lib/bot-preferences";

const modes = [
    ["general", "General coding"],
    ["build", "Write code"],
    ["explain", "Explain code"],
    ["debug", "Debug errors"],
    ["tests", "Write tests"],
    ["review", "Review code"],
    ["learn", "Learning mode"],
] as const;

export function BotSettings({ onOpen }: { onOpen?: () => void }) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<BotPreferences>(defaultBotPreferences);
    const [error, setError] = useState("");

    function save() {
        try {
            saveBotPreferences(draft);
            setOpen(false);
        } catch {
            setError("Could not save preferences in this browser.");
        }
    }

    const field = "w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
    return (
        <Dialog open={open} onOpenChange={(next) => {
            setOpen(next);
            if (next) {
                setDraft(readBotPreferences());
                setError("");
                onOpen?.();
            }
        }}>
            <DialogTrigger render={
                <button type="button" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
                    <SlidersHorizontal className="size-4" /> Bot settings
                </button>
            } />
            <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[20px] p-5 sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-xl font-semibold">Coding assistant settings</DialogTitle>
                    <DialogDescription>Customize replies for this browser. Changes apply to new messages in any chat.</DialogDescription>
                </DialogHeader>
                <form onSubmit={(event) => { event.preventDefault(); save(); }} className="space-y-4">
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Task mode</span>
                        <select className={field} value={draft.mode} onChange={(event) => setDraft({ ...draft, mode: event.target.value as BotPreferences["mode"] })}>
                            {modes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Answer language</span>
                        <select className={field} value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value as BotPreferences["language"] })}>
                            {answerLanguages.map((language) => <option key={language} value={language}>{language === "auto" ? "Match my question" : language}</option>)}
                        </select>
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Preferred language or stack</span>
                        <input className={field} value={draft.stack} maxLength={100} placeholder="e.g. TypeScript, React, Next.js"
                            onChange={(event) => setDraft({ ...draft, stack: event.target.value })} />
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Response length</span>
                        <select className={field} value={draft.length} onChange={(event) => setDraft({ ...draft, length: event.target.value as BotPreferences["length"] })}>
                            <option value="concise">Concise · up to 250 tokens</option>
                            <option value="balanced">Balanced · up to 600 tokens</option>
                            <option value="detailed">Detailed · up to 900 tokens</option>
                        </select>
                    </label>
                    <label className="block space-y-1.5">
                        <span className="text-sm font-medium">Custom instructions</span>
                        <textarea className={field} rows={4} maxLength={1200} value={draft.instructions}
                            placeholder="e.g. Prefer small functions and include examples."
                            onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} />
                        <span className="block text-xs text-muted-foreground">{draft.instructions.length}/1200 characters</span>
                    </label>
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <div className="flex items-center justify-between gap-3">
                        <button type="button" onClick={() => setDraft(defaultBotPreferences)} className="rounded-lg px-2 py-2 text-sm text-muted-foreground hover:bg-accent">Reset defaults</button>
                        <button type="submit" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">Save settings</button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
