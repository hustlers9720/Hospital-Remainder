import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { doctorSlots, listDoctors } from "../controllers/doctorController.js";

const router = Router();

router.get("/", asyncHandler(listDoctors));
router.get("/:id/slots", asyncHandler(doctorSlots));

export default router;
