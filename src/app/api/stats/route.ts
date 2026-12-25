import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { getStats } from "@/lib/server/gameService";

export const GET = route(async () => {
  const user = await requireUser();
  const stats = await getStats(user.id);
  return NextResponse.json({ stats });
});
