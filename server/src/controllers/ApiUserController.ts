/**
 * ============================================================================
 * ApiUserController (RESTful JSON API Controller - Database Persistence)
 * ============================================================================
 * İstanbul Üniversitesi Web Programlama Dersi - Hafta 04: Sınıf İçi Görevler
 * Görev: ApiUserController üzerinden veritabanı (db conn) bağlantılı
 * RESTful JSON CRUD işlemlerini sağlamak.
 * ============================================================================
 */

import { Request, Response } from "express";
import { userModel } from "../models/User.model";
import { JobPostingModel } from "../models/JobPosting.model";
import { AuthRequest } from "../middlewares/auth";

export class ApiUserController {
  /**
   * GET /api/users -> Tüm kullanıcıları JSON formatında listele
   */
  public static async getUsers(req: Request, res: Response): Promise<void> {
    const search = req.query.search as string | undefined;
    const department = req.query.department as string | undefined;
    const role = req.query.role as string | undefined;

    const users = await userModel.findAll({ search, department, role });
    res.status(200).json(users);
  }

  /**
   * GET /api/users/:id -> ID'ye göre tekil kullanıcı getir
   */
  public static async getUserById(req: Request, res: Response): Promise<void> {
    const id = (req.params.id as string)?.trim();
    if (!id) {
      res.status(400).json({ error: "Geçersiz ID formatı." });
      return;
    }

    const user = await userModel.findById(id);
    if (!user) {
      res.status(404).json({ error: `ID: ${id} olan kullanıcı bulunamadı.` });
      return;
    }

    // Kullanıcının ilanlarını yanıta ekle (DB yoksa boş liste)
    let jobs: Awaited<ReturnType<typeof JobPostingModel.findByAuthor>> = [];
    try {
      jobs = await JobPostingModel.findByAuthor(String(user.id));
    } catch {
      jobs = [];
    }

    res.status(200).json({ ...user, jobs });
  }

  /**
   * POST /api/users -> Yeni kullanıcı ekle (201 Created)
   */
  public static async createUser(req: Request, res: Response): Promise<void> {
    const { name, email, role, graduationYear, department, company } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({ error: "'name' alanı zorunludur ve boş olamaz." });
      return;
    }

    if (!graduationYear || isNaN(Number(graduationYear))) {
      res.status(400).json({ error: "'graduationYear' alanı zorunludur ve geçerli bir sayı olmalıdır." });
      return;
    }

    const defaultEmail = email && typeof email === "string" && email.includes("@")
      ? email.trim()
      : `${name.toLowerCase().replace(/\s+/g, ".")}@alumni.edu`;

    if (await userModel.findByEmail(defaultEmail)) {
      res.status(409).json({ error: "Bu e-posta ile kayıtlı bir kullanıcı var." });
      return;
    }

    const newUser = await userModel.create({
      name: name.trim(),
      email: defaultEmail,
      // Bu uç nokta herkese açık: istemci kendine Admin / Faculty rolü veremez
      role: role === "Student" ? "Student" : "Alumni",
      graduationYear: Number(graduationYear),
      department: department ? department.trim() : "Genel",
      company: company ? company.trim() : undefined,
    });

    res.status(201).json(newUser);
  }

  /**
   * PUT /api/users/:id -> Bütünsel güncelleme
   */
  public static async updateUser(req: Request, res: Response): Promise<void> {
    const id = (req.params.id as string)?.trim();
    if (!id) {
      res.status(400).json({ error: "Geçersiz ID formatı." });
      return;
    }

    const { name, email, graduationYear, department, company } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({ error: "'name' alanı zorunludur." });
      return;
    }

    if (!graduationYear || isNaN(Number(graduationYear))) {
      res.status(400).json({ error: "'graduationYear' alanı zorunludur ve geçerli bir sayı olmalıdır." });
      return;
    }

    const current = await userModel.findById(id);
    if (!current) {
      res.status(404).json({ error: `ID: ${id} olan kullanıcı bulunamadı.` });
      return;
    }

    const updatedUser = await userModel.replace(id, {
      name: name.trim(),
      email: email ? email.trim() : `${name.toLowerCase().replace(/\s+/g, ".")}@alumni.edu`,
      role: current.role, // rol yalnızca PATCH /api/admin/users/:id/role ile değişir
      graduationYear: Number(graduationYear),
      department: department ? department.trim() : "Genel",
      company: company ? company.trim() : undefined,
    });

    if (!updatedUser) {
      res.status(404).json({ error: `ID: ${id} olan kullanıcı bulunamadı.` });
      return;
    }

    res.status(200).json(updatedUser);
  }

  /**
   * PATCH /api/users/:id -> Kısmi güncelleme
   */
  public static async patchUser(req: Request, res: Response): Promise<void> {
    const id = (req.params.id as string)?.trim();
    if (!id) {
      res.status(400).json({ error: "Geçersiz ID formatı." });
      return;
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      res.status(400).json({ error: "Güncellenecek en az bir alan belirtilmelidir." });
      return;
    }

    // Rol yalnızca PATCH /api/admin/users/:id/role ile değişir
    const { role: _ignored, ...changes } = req.body;
    const patchedUser = await userModel.patch(id, changes);
    if (!patchedUser) {
      res.status(404).json({ error: `ID: ${id} olan kullanıcı bulunamadı.` });
      return;
    }

    res.status(200).json(patchedUser);
  }

  /**
   * DELETE /api/users/:id -> Kullanıcı kaydını sil
   */
  public static async deleteUser(req: Request, res: Response): Promise<void> {
    const id = (req.params.id as string)?.trim();
    if (!id) {
      res.status(400).json({ error: "Geçersiz ID formatı." });
      return;
    }

    if ((req as AuthRequest).user?.id === id) {
      res.status(409).json({ error: "Yönetici kendi hesabını silemez." });
      return;
    }

    const deletedUser = await userModel.delete(id);
    if (!deletedUser) {
      res.status(404).json({ error: `ID: ${id} olan kullanıcı bulunamadı.` });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Kullanıcı başarıyla silindi.",
      deletedRecord: deletedUser,
    });
  }
}
