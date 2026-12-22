"use client";

import Link from "next/link";
import { SignIn, SignUp } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import { ChaiMark } from "@/features/conversation/components/chai-brand";

export function AuthPanel({ mode }: { mode: "sign-in" | "sign-up" }) {
    const { resolvedTheme } = useTheme();
    const dark = resolvedTheme === "dark";
    const appearance = {
        variables: {
            colorPrimary: dark ? "#62C6C2" : "#116B72",
            colorBackground: dark ? "#1C2B38" : "#FFFFFF",
            colorText: dark ? "#EDF4FA" : "#182534",
            colorTextSecondary: dark ? "#A5B5C5" : "#526477",
            colorInputBackground: dark ? "#16232F" : "#F5F7FA",
            colorInputText: dark ? "#EDF4FA" : "#182534",
            borderRadius: "0.75rem",
        },
        elements: {
            cardBox: "w-full shadow-none",
            card: "w-full p-0 shadow-none",
            headerTitle: "hidden",
            headerSubtitle: "hidden",
            footerAction: "hidden",
            formButtonPrimary: "rounded-xl",
            formFieldInput: "rounded-xl",
        },
    };
    const signingIn = mode === "sign-in";
    return (
        <>
            <ChaiMark className="mb-4 size-11" />
            <h1 className="text-2xl font-semibold tracking-tight">{signingIn ? "Sign in to ChaiGPT" : "Create your account"}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Pick up your saved conversations across devices.</p>
            <nav aria-label="Authentication" className="my-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-sm font-medium">
                <Link href="/sign-in?form=1" aria-current={signingIn ? "page" : undefined} className={`rounded-lg px-3 py-2 text-center ${signingIn ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>Sign in</Link>
                <Link href="/sign-up" aria-current={!signingIn ? "page" : undefined} className={`rounded-lg px-3 py-2 text-center ${!signingIn ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>Create account</Link>
            </nav>
            {signingIn
                ? <SignIn appearance={appearance} forceRedirectUrl="/" />
                : <SignUp appearance={appearance} forceRedirectUrl="/" />}
        </>
    );
}
