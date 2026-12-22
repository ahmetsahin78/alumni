import { Router } from "express";
import { Role } from "@prisma/client";
import { AdminController } from "../controllers/admin.controller";
import { authenticate, authorize } from "../middlewares/auth";

const router = Router();

// Tüm yönetim uç noktaları: önce giriş (401), sonra ADMIN rolü (403)
router.use(authenticate, authorize([Role.ADMIN]));

router.get("/statistics", AdminController.getStatistics);
router.get("/users", AdminController.listUsers);
router.patch("/users/:id/role", AdminController.updateUserRole);
router.patch("/users/:id/verify", AdminController.verifyUser);
router.patch("/users/:id/approve-email", AdminController.approveEmail);
router.delete("/users/:id", AdminController.deleteUser);
router.get("/verifications", AdminController.getPendingUsers);
router.get("/mail/status", AdminController.mailStatus);
router.post("/mail/test", AdminController.sendTestMail);
router.patch("/verifications/:id", AdminController.verifyUser);

export default router;
