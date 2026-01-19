import type { Request, Response } from "express";
import { stockAdjustmentService } from "../services/stockAdjustment.js";
import { prisma } from "../utils/prisma.js";
import {
    applyOffsetPagination,
    buildOffsetResult,
    buildWhereClause,
    buildSearch,
} from "../utils/pagination.js";

export const stockAdjustmentController = {
    async createStockAdjustment(req: Request, res: Response) {
        try {
            const { productId, binId, quantity, reason, notes, createdById } = req.body;

            if (!productId || !binId || quantity === undefined || !reason || !createdById) {
                return res.status(400).json({
                    error: "productId, binId, quantity, reason, and createdById are required",
                });
            }

            const adjustment = await stockAdjustmentService.createStockAdjustment({
                productId,
                binId,
                quantity,
                reason,
                notes,
                createdById,
            });
            res.status(201).json(adjustment);
        } catch (error: any) {
            console.error("Error creating stock adjustment:", error);
            if (error.code === "P2003") {
                return res.status(400).json({ error: "Invalid productId, binId, or createdById" });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async listStockAdjustments(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const search = buildSearch(req.query.q as string, {
                contains: ["referenceNo", "notes"],
            });

            const filters = buildWhereClause(req.query, [
                "productId",
                "binId",
                "status",
                "reason",
                "createdById",
            ]);
            const where = { AND: [search, filters].filter(Boolean) };
            const { skip, take } = applyOffsetPagination({ page, limit });

            const [items, total] = await prisma.$transaction([
                prisma.stockAdjustment.findMany({
                    where,
                    skip,
                    take,
                    orderBy: { createdAt: "desc" },
                    include: {
                        product: true,
                        bin: { include: { warehouse: true } },
                        createdBy: { select: { id: true, name: true, email: true } },
                        voidedBy: { select: { id: true, name: true, email: true } },
                    },
                }),
                prisma.stockAdjustment.count({ where }),
            ]);

            return res.status(200).json(buildOffsetResult(items, total, { page, limit }));
        } catch (error) {
            console.error("Error listing stock adjustments:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async getStockAdjustment(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const adjustment = await stockAdjustmentService.getStockAdjustmentById(id);

            if (!adjustment) {
                return res.status(404).json({ error: "Stock adjustment not found" });
            }

            res.status(200).json(adjustment);
        } catch (error) {
            console.error("Error getting stock adjustment:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async updateStockAdjustment(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { quantity, reason, notes } = req.body;

            const adjustment = await stockAdjustmentService.updateStockAdjustment(id, {
                quantity,
                reason,
                notes,
            });
            res.status(200).json(adjustment);
        } catch (error: any) {
            console.error("Error updating stock adjustment:", error);
            if (error.message === "Stock adjustment not found") {
                return res.status(404).json({ error: error.message });
            }
            if (error.message === "Only pending adjustments can be updated") {
                return res.status(400).json({ error: error.message });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async approveStockAdjustment(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const adjustment = await stockAdjustmentService.approveStockAdjustment(id);
            res.status(200).json(adjustment);
        } catch (error: any) {
            console.error("Error approving stock adjustment:", error);
            if (error.message === "Stock adjustment not found") {
                return res.status(404).json({ error: error.message });
            }
            if (error.message === "Only pending adjustments can be approved") {
                return res.status(400).json({ error: error.message });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async voidStockAdjustment(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { voidedById, voidReason } = req.body;

            if (!voidedById || !voidReason) {
                return res.status(400).json({
                    error: "voidedById and voidReason are required",
                });
            }

            const adjustment = await stockAdjustmentService.voidStockAdjustment(id, {
                voidedById,
                voidReason,
            });
            res.status(200).json(adjustment);
        } catch (error: any) {
            console.error("Error voiding stock adjustment:", error);
            if (error.message === "Stock adjustment not found") {
                return res.status(404).json({ error: error.message });
            }
            if (error.message === "Adjustment is already voided") {
                return res.status(400).json({ error: error.message });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async deleteStockAdjustment(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await stockAdjustmentService.deleteStockAdjustment(id);
            res.status(204).send();
        } catch (error: any) {
            console.error("Error deleting stock adjustment:", error);
            if (error.message === "Stock adjustment not found") {
                return res.status(404).json({ error: error.message });
            }
            if (error.message === "Only pending adjustments can be deleted") {
                return res.status(400).json({ error: error.message });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },
};
