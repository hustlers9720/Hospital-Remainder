import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { createStaff, overview, updateSettings, updateUser } from "../controllers/adminController.js";

const router = Router();

router.use(requireAuth(["admin"]));
router.get("/overview", asyncHandler(overview));
router.patch("/overview", asyncHandler(updateSettings));
router.post("/users", asyncHandler(createStaff));
router.patch("/users", asyncHandler(updateUser));

export default router;
