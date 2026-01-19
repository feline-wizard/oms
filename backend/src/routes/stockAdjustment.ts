import { Router } from "express";
import { stockAdjustmentController } from "../controllers/stockAdjustment.js";

const router = Router();

router.post("/", stockAdjustmentController.createStockAdjustment);
router.get("/", stockAdjustmentController.listStockAdjustments);
router.get("/:id", stockAdjustmentController.getStockAdjustment);
router.patch("/:id", stockAdjustmentController.updateStockAdjustment);
router.post("/:id/approve", stockAdjustmentController.approveStockAdjustment);
router.post("/:id/void", stockAdjustmentController.voidStockAdjustment);
router.delete("/:id", stockAdjustmentController.deleteStockAdjustment);

export default router;
