/**
 * ============================================================================
 * SessionController — sunucudaki HTML sayfaları için giriş / çıkış
 * ============================================================================
 *   GET  /login   -> giriş formu (giriş yapılmışsa ad + çıkış düğmesi)
 *   POST /login   -> çerez yazılır, ?next adresine 303
 *   POST /logout  -> token iptal edilir, çerez silinir, 303 /login
 * Çerez HttpOnly (JavaScript okuyamaz) ve SameSite=Lax (başka siteden gelen POST ile gitmez).
 * ============================================================================
 */
import { NextFunction, Response } from "express";
import { AuthService } from "../services/auth.service";
import { loginSchema } from "../validations/auth.validation";
import { AuthRequest, SESSION_COOKIE, revokeToken, sessionToken, userFromToken } from "../middlewares/auth";
import { SessionViews } from "../views/session.views";

/** Yalnızca site içi yollar (açık yönlendirme yok) */
function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/users";
}

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

export class SessionController {
  static async form(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const raw = sessionToken(req);
      const session = raw ? await userFromToken(raw) : null;
      const user = session && "user" in session ? session.user : null;
      return res.status(200).send(SessionViews.login({ next: safeNext(req.query.next), user }));
    } catch (error) {
      return next(error);
    }
  }

  static async login(req: AuthRequest, res: Response, next: NextFunction) {
    const target = safeNext(req.body?.next);
    const email = String(req.body?.email ?? "");
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).send(SessionViews.login({ next: target, email, error: parsed.error.errors[0].message }));
    }
    try {
      const { token } = await AuthService.login(parsed.data.email, parsed.data.password);
      res.cookie(SESSION_COOKIE, token, cookieOptions());
      return res.redirect(303, target);
    } catch (error: any) {
      if (error?.statusCode !== 401 && error?.statusCode !== 403) return next(error);
      return res.status(error.statusCode).send(SessionViews.login({ next: target, email, error: error.message }));
    }
  }

  static async logout(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const raw = sessionToken(req);
      const session = raw ? await userFromToken(raw) : null;
      if (session && "user" in session) revokeToken(session.token.jti, session.token.exp);
      res.clearCookie(SESSION_COOKIE, cookieOptions());
      return res.redirect(303, "/login");
    } catch (error) {
      return next(error);
    }
  }
}
