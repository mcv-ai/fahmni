import { NextResponse } from "next/server";
import { clearDemoSessionCookie } from "@/lib/session/demo-auth";

export async function POST() {
  await clearDemoSessionCookie();
  return NextResponse.json({ ok: true });
}
