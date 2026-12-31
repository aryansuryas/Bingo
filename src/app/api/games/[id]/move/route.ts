import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { parseId, route, unprocessable } from "@/lib/server/http";
import { makeMove } from "@/lib/server/gameService";
import { moveSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const gameId = parseId(id);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw unprocessable("Request body must be JSON", "bad_json");
  }

  const parsed = moveSchema.safeParse(body);
  if (!parsed.success) {
    throw unprocessable(
      parsed.error.issues[0]?.message ?? "Pick a number between 1 and 25",
      "validation",
    );
  }

  const result = await makeMove(user.id, gameId, parsed.data.number);
  return NextResponse.json({ game: result, playerMove: result.playerMove, aiMove: result.aiMove });
});
