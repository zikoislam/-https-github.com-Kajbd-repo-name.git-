import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      error: null,
      meta: {
        requestId: randomUUID(),
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

export function apiError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      success: false,
      data: null,
      error: { message, ...(details ? { details } : {}) },
      meta: {
        requestId: randomUUID(),
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}
