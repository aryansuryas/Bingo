import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { route, unprocessable } from "@/lib/server/http";
import { createGame, listHistory } from "@/lib/server/gameService";
import { createGameSchema, historyQuerySchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = createGameSchema.safeParse(body);
  if (!parsed.success) {
    throw unprocessable(parsed.error.issues[0]?.message ?? "Choose a difficulty", "validation");
  }
  const game = await createGame(user.id, parsed.data.difficulty);
  return NextResponse.json({ game }, { status: 201 });
});

export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);
  const parsed = historyQuerySchema.safeParse({
    filter: url.searchParams.get("filter") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
  });
  const query = parsed.success ? parsed.data : {};
  const result = await listHistory(user.id, query);
  return NextResponse.json(result);
});
