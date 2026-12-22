import { Suspense } from "react";
import { getConversationPage } from "@/features/conversation/actions/conversation-action";
import { AppSidebar } from "@/features/conversation/components/app-sidebar";

async function SidebarData() {
    const page = await getConversationPage();
    return <AppSidebar conversations={page.items} hasMore={page.hasMore} />;
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex h-dvh overflow-hidden">
            <Suspense
                fallback={
                    <div className="w-64 border-r bg-sidebar animate-pulse" />
                }
            >
                <SidebarData />
            </Suspense>
            <main className="flex min-w-0 flex-1 flex-col overflow-hidden pt-14 lg:pt-0">
                {children}
            </main>
        </div>
    );
}
