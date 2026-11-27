import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { myDoctorProfile, updateDoctorProfile } from "../controllers/doctorController.js";

const router = Router();

router.use(requireAuth(["doctor", "admin"]));
router.get("/profile", asyncHandler(myDoctorProfile));
router.patch("/profile", asyncHandler(updateDoctorProfile));

export default router;
