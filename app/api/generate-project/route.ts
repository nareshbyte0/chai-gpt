import { auth } from "@clerk/nextjs/server";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { availableModels } from "@/lib/available-models";
import { parseGeneratedProject } from "@/lib/studio-projects";
import { aiBusyResponse, aiCapacity } from "@/lib/ai-capacity";

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) return Response.json({ error: "Sign in to generate a project." }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (!body || typeof body.description !== "string" || !body.description.trim() || body.description.length > 3000) {
        return Response.json({ error: "Describe the project in up to 3,000 characters." }, { status: 400 });
    }
    if (!process.env.OPENAI_API_KEY) return Response.json({ error: "The AI provider is not configured." }, { status: 503 });
    const release = await aiCapacity.acquire(request.signal);
    if (!release) return aiBusyResponse();
    try {
        const models = availableModels();
        const model = models.includes(body.model) ? body.model : models[0];
        const result = await generateText({
            model: openai(model),
            system: 'Generate a small, runnable programming starter project. Return only JSON with this shape {"name":"...","files":[{"path":"relative/path","content":"file text"}]}. Include setup instructions in README.md. Keep the project to at most 12 files.',
            prompt: body.description,
            maxOutputTokens: 6000,
            ...(model.startsWith("gpt-6-") ? { providerOptions: { openai: { reasoningEffort: "none" } } } : {}),
            abortSignal: request.signal,
        });
        return Response.json({ project: parseGeneratedProject(result.text), usage: {
            input: result.totalUsage.inputTokens, output: result.totalUsage.outputTokens,
        } });
    } catch {
        return Response.json({ error: "Project generation failed. Try a smaller description." }, { status: 502 });
    } finally { release(); }
}
