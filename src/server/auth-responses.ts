import "server-only";
import { NextResponse } from "next/server";
import type { KNOWN_ERROR_CODES } from "@/lib/errors";

const NO_STORE = { "Cache-Control": "no-store" };

export const authJson = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: NO_STORE });

export const authError = (code: (typeof KNOWN_ERROR_CODES)[number], status: number) =>
  authJson({ code }, status);

export const authEmpty = () => new NextResponse(null, { status: 204, headers: NO_STORE });
