import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function has(key: string) {
  return Boolean(String(process.env[key] ?? "").trim());
}

/** Diagnose whether Mongo env is visible on this Vercel deployment (no secrets leaked). */
export async function GET() {
  return NextResponse.json({
    ok: true,
    vercel: Boolean(process.env.VERCEL),
    vercelEnv: process.env.VERCEL_ENV ?? null,
    hasMongoUri: has("MONGODB_URI") || has("MONGO_URI") || has("MONGODB_URL"),
    keysPresent: {
      MONGODB_URI: has("MONGODB_URI"),
      MONGO_URI: has("MONGO_URI"),
      MONGODB_URL: has("MONGODB_URL"),
    },
  });
}
