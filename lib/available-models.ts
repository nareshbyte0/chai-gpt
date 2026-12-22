export function availableModels() {
    const defaultModel = process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
    const extra = (process.env.OPENAI_MODELS || "").split(",").map((model) => model.trim()).filter(Boolean);
    return [...new Set([defaultModel, ...extra])];
}
