import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { getAuthEnv } from "@/lib/env/server";

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "14d";

function encodeSecret(secret: string) {
  return new TextEncoder().encode(secret);
}

export type AccessTokenPayload = { sub: string };
export type RefreshTokenPayload = { sub: string; sessionId: string };

export async function signAccessToken(payload: AccessTokenPayload) {
  const { JWT_ACCESS_SECRET } = getAuthEnv();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(encodeSecret(JWT_ACCESS_SECRET));
}

export async function verifyAccessToken(
  token: string,
): Promise<AccessTokenPayload | null> {
  const { JWT_ACCESS_SECRET } = getAuthEnv();
  try {
    const { payload } = await jwtVerify(token, encodeSecret(JWT_ACCESS_SECRET));
    return asAccessTokenPayload(payload);
  } catch {
    return null;
  }
}

export async function signRefreshToken(payload: RefreshTokenPayload) {
  const { JWT_REFRESH_SECRET } = getAuthEnv();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_TTL)
    .sign(encodeSecret(JWT_REFRESH_SECRET));
}

export async function verifyRefreshToken(
  token: string,
): Promise<RefreshTokenPayload | null> {
  const { JWT_REFRESH_SECRET } = getAuthEnv();
  try {
    const { payload } = await jwtVerify(token, encodeSecret(JWT_REFRESH_SECRET));
    return asRefreshTokenPayload(payload);
  } catch {
    return null;
  }
}

function asAccessTokenPayload(payload: JWTPayload): AccessTokenPayload | null {
  return typeof payload.sub === "string" ? { sub: payload.sub } : null;
}

function asRefreshTokenPayload(
  payload: JWTPayload,
): RefreshTokenPayload | null {
  return typeof payload.sub === "string" &&
    typeof payload.sessionId === "string"
    ? { sub: payload.sub, sessionId: payload.sessionId }
    : null;
}
