import { NextFunction, Request, Response } from "express";
import { HomeService } from "../services/home.service";

export class HomeController {
  /** GET /api/home -> ana sayfadaki sayılar ve listeler (herkese açık) */
  static async summary(req: Request, res: Response, next: NextFunction) {
    try {
      return res.status(200).json({ success: true, data: await HomeService.summary() });
    } catch (error) {
      return next(error);
    }
  }
}
