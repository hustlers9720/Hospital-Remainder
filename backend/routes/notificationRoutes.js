import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { listNotifications, markNotificationsRead } from "../controllers/notificationController.js";

const router = Router();

router.use(requireAuth());
router.get("/", asyncHandler(listNotifications));
router.patch("/", asyncHandler(markNotificationsRead));

export default router;
