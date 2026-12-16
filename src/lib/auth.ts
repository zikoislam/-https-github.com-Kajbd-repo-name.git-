import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";

const getSecret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET || "kaajbd-dev-secret-change-in-prod");

export interface JwtPayload {
  userId: string;
  role: "customer" | "worker" | "admin";
}

export async function signAccessToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyAccessToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

export async function getAuthUser(req: NextRequest): Promise<JwtPayload | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  return verifyAccessToken(authHeader.slice(7));
}
