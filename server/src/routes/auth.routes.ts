import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth";

const router = Router();

// Herkese açık
router.post("/register", AuthController.register);
router.post("/login", AuthController.login);

// Giriş gerekli (Authorization: Bearer <token>)
router.post("/logout", authenticate, AuthController.logout);
router.get("/me", authenticate, AuthController.getMe);
router.patch("/me", authenticate, AuthController.updateMe);

export default router;
