/**
 * ============================================================================
 * Announcement View Routes (HTML Yönetim Arayüzü Katmanı)
 * ============================================================================
 * İstanbul Üniversitesi Web Programlama Dersi - Hafta 04: Ödev Görevleri (Homework)
 * Duyuruların tarayıcı arayüzü üzerinden listelenmesi, oluşturulması,
 * incelenmesi, düzenlenmesi ve silinmesi rotaları.
 * ============================================================================
 */

import { Router } from "express";
import { Role } from "@prisma/client";
import { pageAuth } from "../middlewares/auth";
import { AnnouncementController } from "../controllers/AnnouncementController";

const router = Router();
// Liste ve detay herkese açık; ekleme, düzenleme ve silme yalnızca yönetici ve akademisyen (oturum çerezi)
const canWrite = pageAuth([Role.ADMIN, Role.FACULTY]);

// 1. Yeni duyuru formu (Önce tanımlanmalı)
router.get("/new", canWrite, AnnouncementController.createForm);

// 2. Duyuru panosu listesi (Read - All) & Yeni duyuru ekle (Create)
router.get("/", AnnouncementController.index);
router.post("/", canWrite, AnnouncementController.create);

// 3. Tekil duyuru inceleme (Read - One)
router.get("/:id", AnnouncementController.show);

// 4. Düzenleme formu ve güncelleme işlemleri (Update)
router.get("/:id/edit", canWrite, AnnouncementController.editForm);
router.post("/:id/edit", canWrite, AnnouncementController.update);
router.post("/:id", canWrite, AnnouncementController.update);

// 5. Silme işlemleri (Delete)
router.post("/:id/delete", canWrite, AnnouncementController.delete);

export default router;

