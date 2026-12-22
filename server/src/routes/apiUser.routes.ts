/**
 * ============================================================================
 * ApiUser Routes (JSON REST API Katmanı)
 * ============================================================================
 * İstanbul Üniversitesi Web Programlama Dersi - Hafta 04: Sınıf İçi Görevler
 * Görev 4: api User rotasını ApiUserController'a bağla.
 * Endpoint: /api/users
 * ============================================================================
 */

import { Router } from "express";
import { ApiUserController } from "../controllers/ApiUserController";
import { ApiJobController } from "../controllers/ApiJobController";
import { validateJobPosting } from "../middlewares/validateJobPosting";
import { Role } from "@prisma/client";
import { authenticate, authorize, selfOrAdmin } from "../middlewares/auth";

const router = Router();

// GET /api/users -> Tüm kullanıcıları listele
router.get("/", ApiUserController.getUsers);

// POST /api/users -> Yeni kullanıcı ekle (201 Created)
router.post("/", ApiUserController.createUser);

// POST /api/users/:id/jobs -> Kullanıcı adına iş ilanı oluştur
//   authenticate (401) -> selfOrAdmin (403) -> validateJobPosting (400) -> controller (404 / 201)
router.post("/:id/jobs", authenticate, selfOrAdmin("id"), validateJobPosting, ApiJobController.createForUser);

// GET /api/users/:id/jobs -> Kullanıcının iş ilanları (bilinmeyen kullanıcı 404)
router.get("/:id/jobs", ApiJobController.listForUser);

// GET /api/users/:id/applications -> Kullanıcının yaptığı başvurular
router.get("/:id/applications", authenticate, selfOrAdmin("id"), ApiJobController.listApplicationsOfUser);

// GET /api/users/:id -> ID'ye göre tekil kullanıcı getir (ilanları "jobs" alanında)
router.get("/:id", ApiUserController.getUserById);

// PUT /api/users/:id -> Bütünsel güncelleme (hesabın sahibi ya da ADMIN)
router.put("/:id", authenticate, selfOrAdmin("id"), ApiUserController.updateUser);

// PATCH /api/users/:id -> Kısmi güncelleme (hesabın sahibi ya da ADMIN)
router.patch("/:id", authenticate, selfOrAdmin("id"), ApiUserController.patchUser);

// DELETE /api/users/:id -> Kullanıcı sil (yalnızca ADMIN)
router.delete("/:id", authenticate, authorize([Role.ADMIN]), ApiUserController.deleteUser);

export default router;

