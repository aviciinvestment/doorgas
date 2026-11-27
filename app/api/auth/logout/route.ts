import { NextResponse, type NextRequest } from "next/server";
import { assertSameOrigin, destroySession } from "@/lib/auth";

export async function POST(_request: NextRequest) {
  try {
    await assertSameOrigin();
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "The request origin was rejected.",
          },
        },
        { status: 403 },
      );
    }

    return NextResponse.json(
      {
        error: {
          code: "LOGOUT_FAILED",
          message: "Unable to end the session.",
        },
      },
      { status: 500 },
    );
  }
}
