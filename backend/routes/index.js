import { Router } from "express";
import authRoutes from "./authRoutes.js";
import appointmentRoutes from "./appointmentRoutes.js";
import doctorRoutes from "./doctorRoutes.js";
import doctorProfileRoutes from "./doctorProfileRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import reminderRoutes from "./reminderRoutes.js";
import adminRoutes from "./adminRoutes.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { runReminders } from "../controllers/reminderController.js";
import { hospitalInfo } from "../controllers/doctorController.js";

const router = Router();

router.get("/hospital", asyncHandler(hospitalInfo));
router.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "carelink-api",
    reminderTestMode: process.env.REMINDER_TEST_MODE === "true",
  });
});

router.use("/auth", authRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/doctors", doctorRoutes);
router.use("/doctor", doctorProfileRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reminders", reminderRoutes);
router.use("/admin", adminRoutes);
router.post("/cron/reminders", requireAuth(), asyncHandler(runReminders));

export default router;
