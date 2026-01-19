import type { Request, Response } from "express";
import { productService } from "../services/product";
import { prisma } from  "../utils/prisma.js";
import { 
    applyOffsetPagination, 
    buildOffsetResult,
    buildWhereClause,
    buildSearch,
} from "../utils/pagination";

export const productController = {
    async createProduct(req: Request, res: Response) {
        try {
            const product = await productService.createProduct(req.body);
            res.status(201).json(product);

        } catch (error) {
            console.error("Error creating product:", error);
            return res.status(500).json({ error: "Internal server error."})
        }
    },
    async listProducts(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const search = buildSearch(req.query.q as string, {
                contains: ['name', 'sku'],
                fullText: ['description']
            });

            const filters = buildWhereClause(req.query, ['category', 'isActive', 'price']);
            const where = { AND: [search, filters].filter(Boolean) };
            const { skip, take } = applyOffsetPagination({ page, limit });
            const [items, total] = await prisma.$transaction([
                prisma.product.findMany({ where, skip, take, orderBy: { createdAt: "desc" } }),
                prisma.product.count({ where }),
            ]);
            
            return res.status(200).json(
                buildOffsetResult(items, total, { page: 2, limit: 10 })
            );

        } catch (error) {
            console.error("Error creating product:", error);
            return res.status(500).json({ error: "Internal server error."})
        }
    },
    async updateProducts(req: Request, res: Response) {
         try {
            const { id } = req.params
            console.log("ID: ", id)
            const product = await productService.updateProduct(id, req.body);
            res.status(201).json(product);

        } catch (error) {
            console.error("Error creating product:", error);
            return res.status(200).json({ error: "Internal server error."})
        }
    }
}