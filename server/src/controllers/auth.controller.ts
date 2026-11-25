/**
 * ============================================================================
 * AuthController — kayıt, giriş, çıkış ve "ben" uç noktaları
 * ============================================================================
 *   POST  /api/auth/register  -> 201 { token, user }   (400 validation failed, 409 e-posta kayıtlı)
 *   POST  /api/auth/login     -> 200 { token, user }   (401 e-posta ya da şifre hatalı)
 *   POST  /api/auth/logout    -> 200                   (token iptal edilir, tekrar kullanılırsa 401)
 *   GET   /api/auth/me        -> 200 kullanıcı          (401 giriş yok)
 *   PATCH /api/auth/me        -> 200 güncel kullanıcı   (kendi profilini düzenler)
 * ============================================================================
 */

import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";
import { registerSchema, loginSchema, updateProfileSchema } from "../validations/auth.validation";
import { AuthRequest, revokeToken } from "../middlewares/auth";

export class AuthController {
  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const data = registerSchema.parse(req.body);
      const result = await AuthService.register(data);
      return res.status(201).json({
        success: true,
        message:
          result.user.role === "ALUMNI"
            ? "Hesabın oluşturuldu. Mezun doğrulaman yönetici onayından sonra tamamlanacak."
            : "Hesabın oluşturuldu.",
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await AuthService.login(email, password);
      return res.status(200).json({ success: true, message: "Giriş başarılı.", data: result });
    } catch (error) {
      return next(error);
    }
  }

  static async logout(req: AuthRequest, res: Response) {
    revokeToken(req.token?.jti, req.token?.exp);
    return res.status(200).json({ success: true, message: "Çıkış yapıldı." });
  }

  static async getMe(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const user = await AuthService.getCurrentUser(req.user!.id);
      return res.status(200).json({ success: true, data: user });
    } catch (error) {
      return next(error);
    }
  }

  static async updateMe(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = updateProfileSchema.parse(req.body);
      const user = await AuthService.updateProfile(req.user!.id, data);
      return res.status(200).json({ success: true, message: "Profilin güncellendi.", data: user });
    } catch (error) {
      return next(error);
    }
  }
}
