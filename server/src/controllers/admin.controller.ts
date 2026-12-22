/**
 * ============================================================================
 * AdminController — yönetim paneli API'si (yalnızca ADMIN)
 * ============================================================================
 *   GET    /api/admin/statistics          -> sistem özeti
 *   GET    /api/admin/users?search=&role= -> kullanıcı listesi
 *   PATCH  /api/admin/users/:id/role      -> rol ver / al        (409 son yönetici)
 *   PATCH  /api/admin/users/:id/verify    -> doğrula / reddet
 *   PATCH  /api/admin/users/:id/approve-email -> e-postayı elle onayla (404 kullanıcı yok)
 *   DELETE /api/admin/users/:id           -> kullanıcıyı sil      (kendini silemezsin)
 *   GET    /api/admin/verifications       -> doğrulama bekleyenler
 *   PATCH  /api/admin/verifications/:id   -> doğrula / reddet (eski uç nokta)
 *   GET    /api/admin/mail/status         -> aktif e-posta sağlayıcısı (mailtrap / console)
 *   POST   /api/admin/mail/test           -> { to? } test e-postası (varsayılan: giriş yapan yönetici)
 * ============================================================================
 */

import { Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { AdminService } from "../services/admin.service";
import { AuthRequest } from "../middlewares/auth";
import { changeRoleSchema, mailTestSchema } from "../validations/auth.validation";
import { MailService } from "../services/mail/mail.service";

export class AdminController {
  static async getStatistics(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      return res.status(200).json({ success: true, data: await AdminService.getStatistics() });
    } catch (error) {
      return next(error);
    }
  }

  static async listUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const role = Object.values(Role).includes(req.query.role as Role) ? (req.query.role as Role) : undefined;
      const users = await AdminService.listUsers(req.query.search ? String(req.query.search) : undefined, role);
      return res.status(200).json({ success: true, data: users });
    } catch (error) {
      return next(error);
    }
  }

  static async mailStatus(req: AuthRequest, res: Response) {
    return res.status(200).json({ success: true, data: MailService.status() });
  }

  static async sendTestMail(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { to } = mailTestSchema.parse(req.body ?? {});
      const recipient = to || req.user!.email;
      try {
        const result = await MailService.test(recipient, req.user!.email);
        return res.status(200).json({
          success: true,
          message: `Test e-postası ${recipient} adresine gönderildi (${result.provider}).`,
          data: result,
        });
      } catch (err: any) {
        // Sağlayıcı hatası (yanlış Mailtrap şifresi vb.) 502: sorun bizde değil, dış serviste
        return res.status(502).json({
          success: false,
          error: "mail provider error",
          message: `E-posta sağlayıcısı hata verdi: ${err?.message ?? "bilinmeyen hata"}`,
        });
      }
    } catch (error) {
      return next(error);
    }
  }

  static async getPendingUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      return res.status(200).json({ success: true, data: await AdminService.getPendingUsers() });
    } catch (error) {
      return next(error);
    }
  }

  static async verifyUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { isVerified } = req.body ?? {};
      if (typeof isVerified !== "boolean") {
        return res.status(400).json({
          error: "validation failed",
          fields: { isVerified: "isVerified true ya da false olmalı." },
        });
      }
      const updated = await AdminService.verifyUser(String(req.params.id), isVerified);
      return res.status(200).json({
        success: true,
        message: `Kullanıcı ${isVerified ? "doğrulandı" : "doğrulaması kaldırıldı"}.`,
        data: updated,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async approveEmail(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = await AdminService.approveEmail(String(req.params.id));
      return res.status(200).json({ success: true, message: `${data.email} onaylandı, artık giriş yapabilir.`, data });
    } catch (error) {
      return next(error);
    }
  }

  static async updateUserRole(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { role } = changeRoleSchema.parse(req.body);
      const updated = await AdminService.updateUserRole(String(req.params.id), role as Role);
      return res.status(200).json({ success: true, message: "Kullanıcının rolü güncellendi.", data: updated });
    } catch (error) {
      return next(error);
    }
  }

  static async deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (req.user!.id === String(req.params.id)) {
        return res.status(409).json({ success: false, error: "Kendi hesabını yönetim panelinden silemezsin." });
      }
      await AdminService.deleteUser(String(req.params.id));
      return res.status(200).json({ success: true, message: "Kullanıcı silindi." });
    } catch (error) {
      return next(error);
    }
  }
}
