import { Router } from "express";
import { productController } from "../controllers/product.js";

const router = Router();

router.post("/", productController.createProduct);
router.get("/", productController.listProducts);
router.patch("/:id", productController.updateProducts);

export default router;
