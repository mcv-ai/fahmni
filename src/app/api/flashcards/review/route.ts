import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";

const bodySchema = z.object({
  cardId: z.string().uuid(),
  status: z.enum(["known", "review", "new"]),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const data = getData();
  if (!data) {
    return NextResponse.json({ error: "SETUP_REQUIRED" }, { status: 503 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  const ok = await data.updateFlashcardReview(
    user.id,
    parsed.data.cardId,
    parsed.data.status,
  );
  if (!ok) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ saved: true });
}
