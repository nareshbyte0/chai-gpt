export type ContextMessage = { role: string; content: string };

// Keep recent context bounded while preserving the current user message.
export function recentChatContext<T extends ContextMessage>(messages: T[], maxMessages = 12, maxCharacters = 48000): T[] {
    const result: T[] = [];
    let remaining = maxCharacters;
    for (const message of messages.slice(-maxMessages).reverse()) {
        if (remaining <= 0) break;
        const content = message.content.length > remaining ? message.content.slice(-remaining) : message.content;
        result.push(content === message.content ? message : { ...message, content });
        remaining -= content.length;
    }
    return result.reverse();
}
