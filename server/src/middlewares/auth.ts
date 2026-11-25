/**
 * ============================================================================
 * Auth Middleware — Authentication (kimsin?) + Authorization (yetkin var mı?)
 * ============================================================================
 *   client ── POST /api/auth/login {email, password} ──►  server
 *   client ◄──────────── 200 { token, user } ──────────── server
 *   client ── GET /api/... + "Authorization: Bearer <token>" ──► authenticate
 *                                                                 └► authorize([ADMIN])
 *
 * authenticate:
 *   1. Bearer token yok / bozuk / süresi dolmuş           -> 401
 *   2. Token çıkış yapılarak iptal edilmiş (logout)        -> 401
 *   3. Kullanıcı artık yok                                 -> 401
 *   4. Rol token'dan DEĞİL veritabanından okunur: yönetici bir rolü değiştirdiğinde
 *      (ör. ADMIN -> ALUMNI) yeni yetki bir sonraki istekte hemen geçerli olur.
 * authorize(roles): req.user.role listede değilse          -> 403
 * ============================================================================
 */

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import prisma from "../prisma";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  token?: { raw: string; jti?: string; exp?: number };
}

export function jwtSecret(): string {
  return process.env.JWT_SECRET || "super_secret_alumni_tracking_jwt_key_2026";
}

/**
 * Çıkış yapılmış (iptal edilmiş) token'lar: jti -> son geçerlilik zamanı (ms).
 * JWT durumsuz olduğu için logout'ta token'ı süresi dolana kadar bu listede tutarız.
 * Süresi dolan kayıtlar her kontrolde temizlenir.
 */
const revoked = new Map<string, number>();

export function revokeToken(jti: string | undefined, expSeconds: number | undefined): void {
  if (!jti) return;
  revoked.set(jti, (expSeconds ?? Math.floor(Date.now() / 1000) + 7 * 86400) * 1000);
}

function isRevoked(jti: string | undefined): boolean {
  const now = Date.now();
  for (const [id, until] of revoked) if (until < now) revoked.delete(id);
  return Boolean(jti && revoked.has(jti));
}

function unauthorized(res: Response, reason: string) {
  return res.status(401).json({ success: false, error: "unauthorized", message: reason });
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized(res, "Bu işlem için giriş yapmalısın (Authorization: Bearer <token>).");
  }

  const raw = authHeader.slice("Bearer ".length).trim();
  let decoded: jwt.JwtPayload & Partial<AuthenticatedUser>;
  try {
    decoded = jwt.verify(raw, jwtSecret()) as jwt.JwtPayload & Partial<AuthenticatedUser>;
  } catch {
    return unauthorized(res, "Oturumun geçersiz ya da süresi dolmuş. Tekrar giriş yap.");
  }

  if (isRevoked(decoded.jti)) {
    return unauthorized(res, "Bu oturumdan çıkış yapılmış. Tekrar giriş yap.");
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: String(decoded.id) },
      select: { id: true, email: true, role: true },
    });
    if (!user) return unauthorized(res, "Hesap bulunamadı.");

    req.user = user;
    req.token = { raw, jti: decoded.jti, exp: decoded.exp };
    return next();
  } catch (err) {
    return next(err);
  }
};

export const authorize = (allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return unauthorized(res, "Bu işlem için giriş yapmalısın.");
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: "forbidden",
        message: `Bu işlem için yetkin yok. Gereken rol: ${allowedRoles.join(" / ")}.`,
      });
    }
    return next();
  };
};

/** Kullanıcı yalnızca kendi kaydında (/:id) işlem yapabilir; ADMIN herkeste yapabilir. */
export const selfOrAdmin = (param = "id") => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return unauthorized(res, "Bu işlem için giriş yapmalısın.");
    if (req.user.role === Role.ADMIN || req.user.id === String(req.params[param])) return next();
    return res.status(403).json({
      success: false,
      error: "forbidden",
      message: "Bu işlemi yalnızca hesabın sahibi ya da bir yönetici yapabilir.",
    });
  };
};
