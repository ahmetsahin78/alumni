import { Router } from "express";
import { HealthController } from "../controllers/health.controller";
import alumniRoutes from "./alumni.routes";
import apiUserRoutes from "./apiUser.routes";
import apiAnnouncementRoutes from "./apiAnnouncement.routes";
import jobRoutes from "./job.routes";
import utilityRoutes from "./utility.routes";
import authRoutes from "./auth.routes";
import adminRoutes from "./admin.routes";

const router = Router();

/**
 * 1. GET /api/health -> JSON system status
 */
router.get("/health", HealthController.check);

/**
 * 2. In-Memory Alumni CRUD Routes (Week 03)
 */
router.use("/alumni", alumniRoutes);

/**
 * 3. In-Memory User REST API Routes (Week 04 MVC Architecture - ApiUserController)
 */
router.use("/users", apiUserRoutes);

/**
 * 4. In-Memory Announcement REST API Routes (Week 04 MVC Homework - ApiAnnouncementController)
 */
router.use("/announcements", apiAnnouncementRoutes);

/**
 * 5. Job Postings & Applications (/api/jobs)
 */
router.use("/jobs", jobRoutes);

/**
 * 6. Authentication & Yönetim (/api/auth, /api/admin)
 */
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);

/**
 * 7. Utility Routes (/api/hello, /api/sum)
 */
router.use("/", utilityRoutes);

export default router;
