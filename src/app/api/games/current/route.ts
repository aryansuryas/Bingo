import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { getCurrentGame } from "@/lib/server/gameService";

export const GET = route(async () => {
  const user = await requireUser();
  const game = await getCurrentGame(user.id);
  return NextResponse.json({ game });
});
