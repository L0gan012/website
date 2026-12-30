import { finishedSize } from "../../measure";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {
  accent,
  coverage,
  decode,
  details,
  glazeName,
  patterns,
} from "../../vessel";

const error = (message: string, status = 400) =>
  Response.json({ error: message }, { status });
const attempts: number[] = [];
const prefix = "data:image/png;base64,";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    origin &&
    origin !== new URL(request.url).origin &&
    origin !== process.env.STUDIO_URL &&
    URL.parse(origin)?.host !== request.headers.get("host")
  )
    return error("Please submit this form from the studio.", 403);
  if (request.headers.get("content-type") !== "application/json")
    return error("Invalid request.", 415);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 2400000) return error("Invalid request size.", 413);
  const data = await request.json().catch(() => null);
  if (!data || typeof data.code !== "string" || data.code.length > 370)
    return error("Invalid design.");
  const { name, email, notes, code, image } = data;
  const design = decode(code);
  if (
    !design ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 80 ||
    /[\r\n]/.test(name) ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ||
    typeof notes !== "string" ||
    notes.length > 1500
  )
    return error("Check your name, email and design.");
  if (
    typeof image !== "string" ||
    !image.startsWith(prefix) ||
    image.length > 2300000
  )
    return error("Missing vessel preview.");
  // Limit bursts per server process.
  const now = Date.now();
  while (attempts.length && attempts[0] < now - 60000) attempts.shift();
  if (attempts.length >= 10)
    return error("Please wait a minute and try again.", 429);
  attempts.push(now);
  let png: Buffer;
  try {
    const source = sharp(Buffer.from(image.slice(prefix.length), "base64"), {
      limitInputPixels: 640 * 640,
    });
    const meta = await source.metadata();
    if (meta.format !== "png" || meta.width !== 640 || meta.height !== 640)
      return error("Invalid vessel preview.");
    png = await source.png().toBuffer();
  } catch {
    return error("Invalid vessel preview. Please reopen the form.");
  }

  const root = path.resolve(
    /* turbopackIgnore: true */ process.env.COMMISSION_DIR || ".commissions",
  );
  const publicRoot = path.resolve("public");
  if (root === publicRoot || root.startsWith(publicRoot + path.sep))
    return error("Private storage is unavailable.", 503);
  const timestamp = new Date().toISOString();
  const id = timestamp.replaceAll(":", "-") + "-" + randomUUID();
  const folder = path.join(root, id);
  const photo = path.join(folder, "vessel.png");
  const record = {
    received: timestamp,
    name: name.trim(),
    email,
    notes: notes.trim(),
    design,
    glazeName: glazeName(design),
    glazePattern: patterns[design.pattern],
    secondaryGlaze:
      design.pattern >= 2
        ? {
            color: accent(design),
            heightPercent: coverage(design),
            from: design.pattern === 2 ? "base" : "rim",
          }
        : undefined,
    finishedDimensions: finishedSize(design),
    settings: details(design),
    wheelPath: "/#vessel=" + code,
    image: "vessel.png",
  };
  try {
    await mkdir(root, { recursive: true, mode: 0o700 });
    await mkdir(folder, { mode: 0o700 });
    await writeFile(photo, png, { flag: "wx", mode: 0o600 });
    try {
      await writeFile(
        path.join(folder, "request.json"),
        JSON.stringify(record, null, 2),
        { flag: "wx", mode: 0o600 },
      );
    } catch (e) {
      await unlink(photo).catch(() => {});
      throw e;
    }
    return Response.json({ sent: true }, { status: 201 });
  } catch {
    return error("We couldn't save your request. Please try again later.", 503);
  }
}
