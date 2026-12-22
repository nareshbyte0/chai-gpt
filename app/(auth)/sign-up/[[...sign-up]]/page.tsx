import { Suspense } from "react";
import { AuthPanel } from "@/features/auth/components/auth-panel";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function SignUpPage() {
    return <AuthShell><Suspense fallback={<p className="text-sm text-muted-foreground">Loading account form…</p>}><AuthPanel mode="sign-up" /></Suspense></AuthShell>;
}
