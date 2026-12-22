import { validStudioPath, type StudioProject } from "./studio-store";

export function parseGeneratedProject(raw: string): StudioProject {
    const value = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    if (!value || typeof value.name !== "string" || !Array.isArray(value.files) || !value.files.length || value.files.length > 30) {
        throw new Error("The model returned an incomplete project.");
    }
    const paths = new Set<string>();
    const files = value.files.map((file: { path?: unknown; content?: unknown }) => {
        if (!file || typeof file.path !== "string" || !validStudioPath(file.path) || paths.has(file.path) ||
            typeof file.content !== "string" || file.content.length > 50000) throw new Error("The model returned an invalid file.");
        paths.add(file.path);
        return { path: file.path, content: file.content, revisions: [{ content: file.content, at: new Date().toISOString() }] };
    });
    return { id: crypto.randomUUID(), name: value.name.trim().slice(0, 80) || "Generated project", files };
}

// Store-only ZIP archive with UTF-8 filenames.
export function projectZip(files: { path: string; content: string }[]): Blob {
    const encoder = new TextEncoder();
    const parts: BlobPart[] = [];
    const directory: BlobPart[] = [];
    let offset = 0, directorySize = 0;
    function crc32(bytes: Uint8Array) {
        let crc = 0xffffffff;
        for (const byte of bytes) {
            crc ^= byte;
            for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
        }
        return (crc ^ 0xffffffff) >>> 0;
    }
    for (const file of files) {
        if (!validStudioPath(file.path)) throw new Error("Invalid file path.");
        const name = encoder.encode(file.path), data = encoder.encode(file.content), crc = crc32(data);
        const local = new Uint8Array(30 + name.length), lv = new DataView(local.buffer);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x800, true);
        lv.setUint16(12, 0x21, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); local.set(name, 30);
        const central = new Uint8Array(46 + name.length), cv = new DataView(central.buffer);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x800, true); cv.setUint16(14, 0x21, true); cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true);
        cv.setUint32(42, offset, true); central.set(name, 46);
        parts.push(local.buffer, data.buffer as ArrayBuffer); directory.push(central.buffer);
        offset += local.length + data.length; directorySize += central.length;
    }
    const end = new Uint8Array(22), view = new DataView(end.buffer);
    view.setUint32(0, 0x06054b50, true); view.setUint16(8, files.length, true); view.setUint16(10, files.length, true);
    view.setUint32(12, directorySize, true); view.setUint32(16, offset, true);
    return new Blob([...parts, ...directory, end.buffer], { type: "application/zip" });
}
