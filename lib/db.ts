import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

function createPrismaClient() {
    const configured = Number(process.env.DB_POOL_MAX);
    const max = Number.isInteger(configured) && configured >= 1 && configured <= 50 ? configured : 5;
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        max,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
    });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
}

function getPrismaClient() {
    const cached = globalForPrisma.prisma;

    if (cached && "conversation" in cached) {
        return cached;
    }

    return createPrismaClient();
}

export const prisma = getPrismaClient();

// Reuse the pool across server bundles in the same process.
globalForPrisma.prisma = prisma;
