import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function luminance(hex: string) {
    const rgb = hex.match(/[\da-f]{2}/gi)?.map((part) => parseInt(part, 16) / 255);
    assert.ok(rgb && rgb.length === 3, `Invalid color ${hex}`);
    const [r, g, b] = rgb.map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
}

const css = readFileSync("app/globals.css", "utf8");
for (const [theme, selector] of [["light", ":root"], ["dark", ".dark"]]) {
    test(`${theme} theme text and action colors meet 4.5:1 contrast`, () => {
        const escaped = selector.replace(".", "\\.");
        const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`))?.[1];
        assert.ok(block, `Missing ${theme} theme`);
        const tokens = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*#([\da-f]{6});/gi)].map((m) => [m[1], m[2]]));
        for (const [foreground, background] of [
            ["foreground", "background"], ["card-foreground", "card"],
            ["muted-foreground", "background"], ["muted-foreground", "card"],
            ["muted-foreground", "sidebar"], ["primary-foreground", "primary"],
            ["secondary-foreground", "secondary"], ["sidebar-foreground", "sidebar"],
        ]) {
            assert.ok(tokens[foreground] && tokens[background], `Missing ${foreground} or ${background}`);
            const ratio = contrast(tokens[foreground], tokens[background]);
            assert.ok(ratio >= 4.5, `${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
        }
    });
}
