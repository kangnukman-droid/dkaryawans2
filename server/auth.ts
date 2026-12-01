import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { UserAccount } from "../shared/types.ts";

const FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
const MIN_PRODUCTION_SECRET_LENGTH = 32;

// In-memory JTI revocation registry for development/single-process runtime
const revokedTokens = new Map<string, number>();

export function isSessionSecretConfigured(): boolean {
  const secret = process.env.SESSION_SECRET?.trim();
  return Boolean(secret && secret.length >= MIN_PRODUCTION_SECRET_LENGTH);
}

export function assertAuthConfig(): void {
  if (process.env.NODE_ENV === "production" && !isSessionSecretConfigured()) {
    throw new Error(
      `FATAL SECURITY CONFIG: SESSION_SECRET wajib diatur minimal ${MIN_PRODUCTION_SECRET_LENGTH} karakter di lingkungan produksi.`
    );
  }
}

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= MIN_PRODUCTION_SECRET_LENGTH) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET tidak valid untuk lingkungan produksi.");
  }
  return configured && configured.length > 0 ? configured : FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export interface TokenPayload {
  jti: string;
  sub: string;
  email: string;
  displayName: string;
  isGuest: boolean;
  iat: number;
  exp: number;
}

function pruneExpiredRevocations(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp < now) {
      revokedTokens.delete(jti);
    }
  }
}

export function revokeToken(jti: string, exp: number): void {
  pruneExpiredRevocations();
  revokedTokens.set(jti, exp);
}

export function isTokenRevoked(jti: string): boolean {
  pruneExpiredRevocations();
  return revokedTokens.has(jti);
}

export function clearRevokedTokensForTest(): void {
  revokedTokens.clear();
}

export function signSessionToken(user: UserAccount): string {
  const now = Date.now();
  const payload: TokenPayload = {
    jti: crypto.randomUUID(),
    sub: user.id,
    email: user.email,
    displayName: user.displayName,
    isGuest: user.isGuest,
    iat: now,
    exp: now + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<TokenPayload>;
    if (
      !payload.sub ||
      !payload.jti ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now() ||
      typeof payload.isGuest !== "boolean"
    ) {
      return null;
    }
    if (isTokenRevoked(payload.jti)) {
      return null;
    }
    return payload as TokenPayload;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  user?: UserAccount;
  tokenPayload?: TokenPayload;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Autentikasi diperlukan. Silakan mulai sesi terlebih dahulu.",
    });
    return;
  }
  const token = header.slice("Bearer ".length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: "Sesi tidak valid atau sudah kedaluwarsa." });
    return;
  }
  req.user = {
    id: payload.sub,
    email: payload.email,
    displayName: payload.displayName,
    isGuest: payload.isGuest,
    createdAt: "",
  };
  req.tokenPayload = payload;
  next();
}
