import { notFound } from "next/navigation";
import { getConversation } from "@/features/conversation/actions/conversation-action";
import { ChatView } from "@/features/conversation/components/chat-view";

// This page fetches user-specific DB data — disable static prerendering
export const instant = false;

type Props = {
    params: Promise<{ conversationId: string }>;
};

export default async function ChatPage({ params }: Props) {
    const { conversationId } = await params;

    const conversation = await getConversation(conversationId);

    if (!conversation) {
        notFound();
    }

    return (
        <ChatView
            key={conversation.id}
            conversationId={conversation.id}
            initialMessages={conversation.messages}
            hasEarlier={conversation.hasEarlier}
            conversationTitle={conversation.title}
        />
    );
}

