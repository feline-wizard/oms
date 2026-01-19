import { Router } from "express";
import { binController } from "../controllers/bin.js";

const router = Router();

router.post("/", binController.createBin);
router.get("/", binController.listBins);
router.get("/:id", binController.getBin);
router.patch("/:id", binController.updateBin);
router.delete("/:id", binController.deleteBin);

export default router;
