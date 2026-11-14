import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const { valid, username } = await verifySessionToken(token);

  return NextResponse.json({
    authenticated: valid,
    username: valid ? username : null,
  });
}

