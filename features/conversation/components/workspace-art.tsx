export function WorkspaceArt() {
    return <svg className="workspace-art" viewBox="0 0 260 154" fill="none" aria-hidden="true">
        <defs><pattern id="workspace-grid" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" fill="none" stroke="currentColor" strokeOpacity=".12" />
        </pattern></defs>
        <rect x="1" y="1" width="258" height="152" rx="18" fill="url(#workspace-grid)" />
        <rect x="35" y="20" width="190" height="113" rx="11" className="art-window" stroke="currentColor" strokeOpacity=".32" />
        <path d="M35 43h190" stroke="currentColor" strokeOpacity=".23" />
        <circle cx="48" cy="32" r="2.5" fill="currentColor" opacity=".55" />
        <circle cx="57" cy="32" r="2.5" fill="currentColor" opacity=".3" />
        <circle cx="66" cy="32" r="2.5" fill="currentColor" opacity=".2" />
        <path d="M52 59h12m-12 13h12m-12 13h12m-12 13h12m-12 13h12" stroke="currentColor" strokeOpacity=".23" strokeWidth="2" strokeLinecap="round" />
        <path d="M76 59h39m7 0h30M88 72h27m7 0h55M88 85h65m7 0h23M76 98h38m-38 13h55" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M76 59h39m12 26h25m-64 13h25" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
        <rect x="190" y="103" width="45" height="34" rx="9" fill="var(--primary)" />
        <path d="m202 114 6 6-6 6m10 0h10" stroke="var(--primary-foreground)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>;
}
