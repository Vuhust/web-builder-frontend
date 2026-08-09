import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
]);

export async function GET() {
  ensureUploadDir();
  const files = fs
    .readdirSync(UPLOAD_DIR)
    .filter((name) => name !== ".gitkeep")
    .map((name) => {
      const full = path.join(UPLOAD_DIR, name);
      const stat = fs.statSync(full);
      return {
        name,
        url: `/uploads/${name}`,
        size: stat.size,
        updatedAt: stat.mtime.toISOString(),
        type: name.match(/\.(mp4|webm)$/i) ? "video" : "image",
      };
    })
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  return NextResponse.json({ success: true, data: files });
}

export async function POST(request: NextRequest) {
  ensureUploadDir();

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, message: "Missing file" },
      { status: 400 }
    );
  }

  if (!ALLOWED.has(file.type)) {
    return NextResponse.json(
      { success: false, message: "Only image/video files are allowed" },
      { status: 400 }
    );
  }

  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json(
      { success: false, message: "Max file size is 15MB" },
      { status: 400 }
    );
  }

  const ext = path.extname(file.name) || ".bin";
  const safeExt = ext.toLowerCase().replace(/[^.a-z0-9]/g, "");
  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);

  const url = `/uploads/${filename}`;
  return NextResponse.json({
    success: true,
    data: {
      name: filename,
      url,
      size: file.size,
      type: file.type.startsWith("video/") ? "video" : "image",
    },
  });
}

export async function DELETE(request: NextRequest) {
  ensureUploadDir();
  const name = request.nextUrl.searchParams.get("name");
  if (!name || name.includes("..") || name.includes("/")) {
    return NextResponse.json(
      { success: false, message: "Invalid file name" },
      { status: 400 }
    );
  }

  const full = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(full)) {
    return NextResponse.json(
      { success: false, message: "File not found" },
      { status: 404 }
    );
  }

  fs.unlinkSync(full);
  return NextResponse.json({ success: true });
}
