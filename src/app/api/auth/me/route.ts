import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAuthenticated } from "@/lib/auth/utils";
import User from "@/lib/models/user";
import dbConnect from "@/lib/db";

/** Public profile: never the password hash or the Google subject id. */
function toProfile(user: {
  toObject(): Record<string, unknown>;
  password?: string;
  googleSub?: string;
}) {
  const data = user.toObject();
  delete data.password;
  delete data.googleSub;
  return {
    ...data,
    googleLinked: Boolean(user.googleSub),
    hasPassword: Boolean(user.password),
  };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await isAuthenticated(request);
    if (!auth) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();
    const user = await User.findById(auth.userId).select("+password +googleSub");
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(toProfile(user), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {

    return NextResponse.json(
      { error: "Error fetching user data" },
      { status: 500 }
    );
  }
}

const profileUpdateSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(60, "Name must contain at most 60 characters")
    .regex(/^[^<>]*$/, "Name contains invalid characters"),
});

/** PATCH /api/auth/me: update the signed-in user's display name. */
export async function PATCH(request: NextRequest) {
  try {
    const auth = await isAuthenticated(request);
    if (!auth) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const parsed = profileUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile" },
        { status: 400 }
      );
    }

    await dbConnect();
    const user = await User.findById(auth.userId).select("+password +googleSub");
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    user.name = parsed.data.name;
    await user.save();

    return NextResponse.json(toProfile(user), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error: unknown) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    return NextResponse.json({ error: "Could not update profile" }, { status: 500 });
  }
}
