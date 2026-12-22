import { availableModels } from "@/lib/available-models";
import { connection } from "next/server";

export async function GET() {
    await connection();
    return Response.json({ models: availableModels() }, { headers: { "Cache-Control": "no-store" } });
}
