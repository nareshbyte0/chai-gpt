"use server";

import { prisma } from "@/lib/db";
import { getDbUser } from "@/lib/auth/get-db-user";

export async function getConversations() {
    return (await getConversationPage()).items;
}

export async function getConversationPage(query = "", cursor?: string) {
    const user = await getDbUser();
    const rows = await prisma.conversation.findMany({
        where: { userId: user.id, ...(query.trim() ? { title: { contains: query.trim().slice(0, 100), mode: "insensitive" as const } } : {}) },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        take: 51,
        select: { id: true, title: true, updatedAt: true },
    });
    return { items: rows.slice(0, 50), hasMore: rows.length > 50 };
}

export async function getConversation(conversationId: string) {
    const user = await getDbUser();

    const conversation = await prisma.conversation.findFirst({
        where: { id: conversationId, userId: user.id },
        include: {
            messages: {
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                take: 101,
            },
        },
    });
    if (!conversation) return null;
    return { ...conversation, messages: conversation.messages.slice(0, 100).reverse(), hasEarlier: conversation.messages.length > 100 };
}

export async function getEarlierMessages(conversationId: string, cursor: string) {
    const user = await getDbUser();
    const rows = await prisma.message.findMany({
        where: { conversationId, conversation: { userId: user.id } },
        cursor: { id: cursor }, skip: 1,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 101,
    });
    return { items: rows.slice(0, 100).reverse(), hasMore: rows.length > 100 };
}

export async function createConversation(title = "New chat") {
    const user = await getDbUser();

    return prisma.conversation.create({
        data: {
            userId: user.id,
            title,
        },
    });
}

export async function updateConversation(conversationId: string, title: string) {
    const trimmedTitle = title.trim().slice(0, 100);
    if (!trimmedTitle) throw new Error("A conversation name is required.");
    const user = await getDbUser();

    return prisma.conversation.update({
        where: { id: conversationId, userId: user.id },
        data: { title: trimmedTitle },
    });
}

export async function updateConversationTitle(conversationId: string, title: string) {
    return updateConversation(conversationId, title);
}

export async function deleteConversation(conversationId: string) {
    const user = await getDbUser();

    return prisma.conversation.delete({
        where: { id: conversationId, userId: user.id },
    });
}
