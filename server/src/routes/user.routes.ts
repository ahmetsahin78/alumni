/**
 * ============================================================================
 * User View Routes (HTML Katmanı)
 * ============================================================================
 * İstanbul Üniversitesi Web Programlama Dersi - Hafta 04: Sınıf İçi Görevler
 * Görev 5 & 6:
 * - GET /users -> Listeleme (R)
 * - POST /users -> Yeni kayıt oluşturma (C)
 * - Kalan tüm CRUD operasyonları (Detay, Form, Güncelleme, Silme)
 * ============================================================================
 */

import { Router } from "express";
import { Role } from "@prisma/client";
import { pageAuth } from "../middlewares/auth";
import { UserController } from "../controllers/UserController";

const router = Router();
// Liste ve detay herkese açık; ekleme, düzenleme ve silme yalnızca yönetici (oturum çerezi)
const canWrite = pageAuth([Role.ADMIN]);

// 1. Yeni kullanıcı formu (Önce tanımlanmalı ki /users/:id ile çakışmasın)
router.get("/new", canWrite, UserController.createForm);

// 2. Kullanıcı listesi (Read - All) & Yeni kayıt ekleme (Create)
router.get("/", UserController.index);
router.post("/", canWrite, UserController.create);

// 3. Tekil kullanıcı detay (Read - One)
router.get("/:id", UserController.show);

// 4. Düzenleme formu ve güncelleme işlemleri (Update)
router.get("/:id/edit", canWrite, UserController.editForm);
router.post("/:id/edit", canWrite, UserController.update);
router.post("/:id", canWrite, UserController.update);

// 5. Silme işlemleri (Delete)
router.post("/:id/delete", canWrite, UserController.delete);

export default router;

