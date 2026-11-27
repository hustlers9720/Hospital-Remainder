import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { listReminders, runReminders } from "../controllers/reminderController.js";

const router = Router();

router.use(requireAuth());
router.get("/", asyncHandler(listReminders));
router.post("/run", asyncHandler(runReminders));

export default router;
