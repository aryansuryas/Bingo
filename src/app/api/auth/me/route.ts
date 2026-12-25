import { NextResponse } from "next/server";
import { getSessionUser, toPublicUser } from "@/lib/server/auth";
import { route, unauthorized } from "@/lib/server/http";

export const GET = route(async () => {
  const user = await getSessionUser();
  if (!user) throw unauthorized("Not logged in");
  return NextResponse.json({ user: toPublicUser(user) });
});
