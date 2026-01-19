import { Router } from "express";
import { orderController } from "../controllers/order.js";

const router = Router();

router.post("/", orderController.createOrder);
router.get("/", orderController.listOrders);
router.get("/:id", orderController.getOrder);

// Status update routes
router.patch("/:id/status", orderController.updateStatus);
router.post("/:id/process", orderController.processOrder);
router.post("/:id/pick", orderController.pickOrder);
router.post("/:id/pack", orderController.packOrder);
router.post("/:id/ship", orderController.shipOrder);
router.post("/:id/deliver", orderController.deliverOrder);
router.post("/:id/cancel", orderController.cancelOrder);

export default router;
