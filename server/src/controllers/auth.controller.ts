/**
 * ============================================================================
 * AuthController — kayıt, giriş, çıkış ve "ben" uç noktaları
 * ============================================================================
 *   POST  /api/auth/register  -> 201 { user }          (400 validation failed, 409 e-posta kayıtlı; doğrulama e-postası gider)
 *   POST  /api/auth/verify-email        -> 200          (400 bağlantı geçersiz / süresi dolmuş)
 *   POST  /api/auth/resend-verification -> 200          (hesap olsun olmasın aynı cevap)
 *   POST  /api/auth/login     -> 200 { token, user }   (401 e-posta ya da şifre hatalı, 403 e-posta doğrulanmamış)
 *   POST  /api/auth/logout    -> 200                   (token iptal edilir, tekrar kullanılırsa 401)
 *   GET   /api/auth/me        -> 200 kullanıcı          (401 giriş yok)
 *   PATCH /api/auth/me        -> 200 güncel kullanıcı   (kendi profilini düzenler)
 *   POST  /api/auth/forgot-password -> 200 (hesap olsun olmasın aynı cevap; varsa e-posta gider)
 *   POST  /api/auth/reset-password  -> 200 şifre değişti  (400 bağlantı geçersiz / süresi dolmuş)
 * ============================================================================
 */

import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../validations/auth.validation";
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
            ? "Hesabın oluşturuldu. E-postana gönderdiğimiz bağlantıyla adresini doğrula. Mezun dizininde yönetici onayından sonra görünürsün."
            : "Hesabın oluşturuldu. E-postana gönderdiğimiz bağlantıyla adresini doğrula.",
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      await AuthService.verifyEmail(verifyEmailSchema.parse(req.body).token);
      return res.status(200).json({ success: true, message: "E-postan doğrulandı. Artık giriş yapabilirsin." });
    } catch (error) {
      return next(error);
    }
  }

  static async resendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      await AuthService.resendVerification(forgotPasswordSchema.parse(req.body).email);
      return res.status(200).json({
        success: true,
        message: "Bu e-posta ile doğrulanmamış bir hesap varsa yeni bağlantı gönderildi. Bir dakikada en fazla bir e-posta gider.",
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

  static async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      await AuthService.forgotPassword(email);
      return res.status(200).json({
        success: true,
        message: "Bu e-posta ile kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi.",
      });
    } catch (error) {
      return next(error);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, password } = resetPasswordSchema.parse(req.body);
      await AuthService.resetPassword(token, password);
      return res.status(200).json({ success: true, message: "Şifren değişti. Yeni şifrenle giriş yapabilirsin." });
    } catch (error) {
      return next(error);
    }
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
