"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type Recognition = {
    continuous: boolean; interimResults: boolean; lang: string;
    onresult: ((event: SpeechEvent) => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onend: (() => void) | null;
    start: () => void; stop: () => void; abort: () => void;
};
type SpeechWindow = Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
};

export function VoiceInput({ onText }: { onText: (text: string) => void }) {
    const recognition = useRef<Recognition | null>(null);
    const [listening, setListening] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => () => { recognition.current?.abort(); }, []);
    function toggle() {
        if (listening) { recognition.current?.stop(); return; }
        const Speech = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
        if (!Speech) { setError("Voice input is unavailable in this browser."); return; }
        setError("");
        const instance = new Speech();
        instance.continuous = false;
        instance.interimResults = false;
        instance.lang = document.documentElement.lang || "en";
        instance.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) onText(event.results[i][0].transcript);
            }
        };
        instance.onerror = () => setError("Voice input could not start or was interrupted.");
        instance.onend = () => { recognition.current = null; setListening(false); };
        recognition.current = instance;
        try { instance.start(); setListening(true); }
        catch { recognition.current = null; setError("Voice input could not start."); }
    }
    return <div className="flex items-center gap-1">
        <button type="button" aria-label={listening ? "Stop voice input" : "Start voice input"} title="Voice input may use your browser's speech service"
            onClick={toggle} className={listening ? "rounded-lg bg-secondary p-2 text-primary" : "rounded-lg p-2 text-muted-foreground hover:bg-accent"}>
            {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
        </button>
        {listening && <span className="text-xs text-primary">Listening…</span>}
        {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
    </div>;
}
