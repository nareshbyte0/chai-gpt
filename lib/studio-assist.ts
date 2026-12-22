export function parseFlowSteps(raw: string): string[] {
    const parsed: unknown = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    if (!Array.isArray(parsed) || !parsed.length || parsed.length > 30 || parsed.some((step) => typeof step !== "string" || !step.trim())) {
        throw new Error("The model returned invalid flowchart steps.");
    }
    return parsed.map((step: string) => step.trim().slice(0, 160));
}
