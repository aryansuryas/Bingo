import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { parseId, route } from "@/lib/server/http";
import { getGame } from "@/lib/server/gameService";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const gameId = parseId(id);
  const game = await getGame(user.id, gameId);
  return NextResponse.json({ game });
});
