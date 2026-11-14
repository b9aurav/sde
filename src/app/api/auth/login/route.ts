import { NextRequest, NextResponse } from "next/server";
import {
  getAdminCredentials,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body || {};

    if (!username || !password) {
      return NextResponse.json(
        { error: "User ID and Password are required" },
        { status: 400 }
      );
    }

    const admin = getAdminCredentials();

    const normalizedInputUser = String(username).trim().toLowerCase();
    const normalizedAdminUser = String(admin.username).trim().toLowerCase();

    // Constant-time or direct string equality check for single-user auth
    if (
      normalizedInputUser !== normalizedAdminUser ||
      String(password).trim() !== String(admin.password).trim()
    ) {
      return NextResponse.json(
        { error: "Invalid User ID or Password. Please try again." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(admin.username);

    const response = NextResponse.json({
      success: true,
      username: admin.username,
      message: "Authentication successful",
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Internal server error during login" },
      { status: 500 }
    );
  }
}

