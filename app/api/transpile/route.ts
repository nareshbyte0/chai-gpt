import ts from "typescript";

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.code !== "string" || body.code.length > 50000) {
        return Response.json({ error: "Provide up to 50,000 characters of TypeScript." }, { status: 400 });
    }
    const result = ts.transpileModule(body.code, {
        compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None },
        reportDiagnostics: true,
    });
    const errors = result.diagnostics?.filter((item) => item.category === ts.DiagnosticCategory.Error)
        .map((item) => ts.flattenDiagnosticMessageText(item.messageText, "\n")) || [];
    return Response.json(errors.length ? { error: errors.join("\n") } : { code: result.outputText });
}
