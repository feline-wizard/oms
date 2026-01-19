import type { Request, Response } from "express";
import { binService } from "../services/bin.js";
import { prisma } from "../utils/prisma.js";
import {
    applyOffsetPagination,
    buildOffsetResult,
    buildWhereClause,
    buildSearch,
} from "../utils/pagination.js";

export const binController = {
    async createBin(req: Request, res: Response) {
        try {
            const { warehouseId, code, zone, type, isActive } = req.body;

            if (!warehouseId || !code) {
                return res.status(400).json({ error: "warehouseId and code are required" });
            }

            const bin = await binService.createBin({ warehouseId, code, zone, type, isActive });
            res.status(201).json(bin);
        } catch (error: any) {
            console.error("Error creating bin:", error);
            if (error.code === "P2002") {
                return res.status(409).json({ error: "Bin code already exists in this warehouse" });
            }
            if (error.code === "P2003") {
                return res.status(400).json({ error: "Warehouse not found" });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async listBins(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const search = buildSearch(req.query.q as string, {
                contains: ["code"],
            });

            const filters = buildWhereClause(req.query, ["warehouseId", "zone", "type", "isActive"]);
            const where = { AND: [search, filters].filter(Boolean) };
            const { skip, take } = applyOffsetPagination({ page, limit });

            const [items, total] = await prisma.$transaction([
                prisma.bin.findMany({
                    where,
                    skip,
                    take,
                    orderBy: { createdAt: "desc" },
                    include: { warehouse: true },
                }),
                prisma.bin.count({ where }),
            ]);

            return res.status(200).json(buildOffsetResult(items, total, { page, limit }));
        } catch (error) {
            console.error("Error listing bins:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async getBin(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const bin = await binService.getBinById(id);

            if (!bin) {
                return res.status(404).json({ error: "Bin not found" });
            }

            res.status(200).json(bin);
        } catch (error) {
            console.error("Error getting bin:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async updateBin(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { code, zone, type, isActive } = req.body;

            const bin = await binService.updateBin(id, { code, zone, type, isActive });
            res.status(200).json(bin);
        } catch (error: any) {
            console.error("Error updating bin:", error);
            if (error.code === "P2025") {
                return res.status(404).json({ error: "Bin not found" });
            }
            if (error.code === "P2002") {
                return res.status(409).json({ error: "Bin code already exists in this warehouse" });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async deleteBin(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await binService.deleteBin(id);
            res.status(204).send();
        } catch (error: any) {
            console.error("Error deleting bin:", error);
            if (error.code === "P2025") {
                return res.status(404).json({ error: "Bin not found" });
            }
            return res.status(500).json({ error: "Internal server error" });
        }
    },
};
