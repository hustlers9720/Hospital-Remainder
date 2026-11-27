import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createAppointment,
  getAppointment,
  listAppointments,
  updateAppointment,
} from "../controllers/appointmentController.js";

const router = Router();

router.use(requireAuth());
router.get("/", asyncHandler(listAppointments));
router.post("/", asyncHandler(createAppointment));
router.get("/:id", asyncHandler(getAppointment));
router.patch("/:id", asyncHandler(updateAppointment));

export default router;
