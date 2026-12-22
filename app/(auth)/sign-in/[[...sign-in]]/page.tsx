import { Suspense } from "react";
import { AuthPanel } from "@/features/auth/components/auth-panel";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { PublicLanding } from "@/features/auth/components/public-landing";

type SignInProps = {
    params: Promise<{ "sign-in"?: string[] }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function SignInPage(props: SignInProps) {
    return <Suspense fallback={<PublicLanding signInHref="/sign-in?form=1" />}>
        <SignInContent {...props} />
    </Suspense>;
}

async function SignInContent({ params, searchParams }: SignInProps) {
    const [path, query] = await Promise.all([params, searchParams]);
    const showForm = Boolean(path["sign-in"]?.length || query.form || Object.keys(query).some((key) => key !== "redirect_url"));
    if (!showForm) {
        const redirect = typeof query.redirect_url === "string" ? query.redirect_url : undefined;
        const signInHref = redirect ? "/sign-in?" + new URLSearchParams({ form: "1", redirect_url: redirect }).toString() : "/sign-in?form=1";
        return <PublicLanding signInHref={signInHref} />;
    }
    return <AuthShell><Suspense fallback={<p className="text-sm text-muted-foreground">Loading sign in…</p>}><AuthPanel mode="sign-in" /></Suspense></AuthShell>;
}
