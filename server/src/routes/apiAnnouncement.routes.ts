/**
 * ============================================================================
 * ApiAnnouncement Routes (JSON REST API Katmanı)
 * ============================================================================
 * İstanbul Üniversitesi Web Programlama Dersi - Hafta 04: Ödev Görevleri (Homework)
 * Duyuruların JSON REST API üzerinden yönetilmesini sağlayan uç noktalar.
 * Endpoint: /api/announcements
 * ============================================================================
 */

import { Router } from "express";
import { Role } from "@prisma/client";
import { ApiAnnouncementController } from "../controllers/ApiAnnouncementController";
import { authenticate, authorize } from "../middlewares/auth";

const router = Router();
// Duyuruyu herkes okur; yalnızca yönetici ve akademisyen yazar
const canWrite = [authenticate, authorize([Role.ADMIN, Role.FACULTY])];

// GET /api/announcements -> Tüm duyuruları listele
router.get("/", ApiAnnouncementController.getAnnouncements);

// POST /api/announcements -> Yeni duyuru ekle (201 Created)
router.post("/", canWrite, ApiAnnouncementController.createAnnouncement);

// GET /api/announcements/:id -> ID'ye göre tekil duyuru getir
router.get("/:id", ApiAnnouncementController.getAnnouncementById);

// PUT /api/announcements/:id -> Bütünsel güncelleme
router.put("/:id", canWrite, ApiAnnouncementController.updateAnnouncement);

// PATCH /api/announcements/:id -> Kısmi güncelleme
router.patch("/:id", canWrite, ApiAnnouncementController.patchAnnouncement);

// DELETE /api/announcements/:id -> Duyuru sil
router.delete("/:id", canWrite, ApiAnnouncementController.deleteAnnouncement);

export default router;

