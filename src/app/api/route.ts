import { NextResponse } from "next/server";
import { getAppMode } from "@/lib/config";
import { activeProviderName } from "@/lib/ai/provider";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "fahhemny-ai",
    mode: getAppMode(),
    aiProvider: activeProviderName() ?? "not-configured",
    time: new Date().toISOString(),
  });
}
