export type DiffLine = { kind: "same" | "added" | "removed"; text: string };

// Bound the table size for interactive use.
export function lineDiff(before: string, after: string): DiffLine[] {
    const a = before.split("\n");
    const b = after.split("\n");
    if (a.length > 300 || b.length > 300) throw new Error("Use up to 300 lines per version.");
    const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
            table[i][j] = a[i] === b[j] ? 1 + table[i + 1][j + 1] : Math.max(table[i + 1][j], table[i][j + 1]);
        }
    }
    const lines: DiffLine[] = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
        if (i < a.length && j < b.length && a[i] === b[j]) { lines.push({ kind: "same", text: a[i++] }); j++; }
        else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1])) lines.push({ kind: "removed", text: a[i++] });
        else lines.push({ kind: "added", text: b[j++] });
    }
    return lines;
}
