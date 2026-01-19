import { prisma } from "../utils/prisma.js";
import { AdjustmentReason, AdjustmentStatus } from "@prisma/client";

interface CreateStockAdjustmentInput {
    productId: string;
    binId: string;
    quantity: number;
    reason: AdjustmentReason;
    notes?: string;
    createdById: string;
}

interface UpdateStockAdjustmentInput {
    quantity?: number;
    reason?: AdjustmentReason;
    notes?: string;
}

interface VoidStockAdjustmentInput {
    voidedById: string;
    voidReason: string;
}

export const stockAdjustmentService = {
    async createStockAdjustment(data: CreateStockAdjustmentInput) {
        const adjustment = await prisma.stockAdjustment.create({
            data: {
                productId: data.productId,
                binId: data.binId,
                quantity: data.quantity,
                reason: data.reason,
                notes: data.notes,
                createdById: data.createdById,
                status: AdjustmentStatus.PENDING,
            },
            include: {
                product: true,
                bin: { include: { warehouse: true } },
                createdBy: { select: { id: true, name: true, email: true } },
            },
        });
        return adjustment;
    },

    async getStockAdjustmentById(id: string) {
        const adjustment = await prisma.stockAdjustment.findUnique({
            where: { id },
            include: {
                product: true,
                bin: { include: { warehouse: true } },
                createdBy: { select: { id: true, name: true, email: true } },
                voidedBy: { select: { id: true, name: true, email: true } },
            },
        });
        return adjustment;
    },

    async updateStockAdjustment(id: string, data: UpdateStockAdjustmentInput) {
        const existing = await prisma.stockAdjustment.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new Error("Stock adjustment not found");
        }

        if (existing.status !== AdjustmentStatus.PENDING) {
            throw new Error("Only pending adjustments can be updated");
        }

        const adjustment = await prisma.stockAdjustment.update({
            where: { id },
            data,
            include: {
                product: true,
                bin: { include: { warehouse: true } },
                createdBy: { select: { id: true, name: true, email: true } },
            },
        });
        return adjustment;
    },

    async approveStockAdjustment(id: string) {
        const existing = await prisma.stockAdjustment.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new Error("Stock adjustment not found");
        }

        if (existing.status !== AdjustmentStatus.PENDING) {
            throw new Error("Only pending adjustments can be approved");
        }

        const adjustment = await prisma.$transaction(async (tx) => {
            // Update stock adjustment status
            const updated = await tx.stockAdjustment.update({
                where: { id },
                data: { status: AdjustmentStatus.APPROVED },
                include: {
                    product: true,
                    bin: { include: { warehouse: true } },
                    createdBy: { select: { id: true, name: true, email: true } },
                },
            });

            // Update inventory quantity
            await tx.inventory.upsert({
                where: {
                    productId_binId: {
                        productId: existing.productId,
                        binId: existing.binId,
                    },
                },
                update: {
                    quantityOnHand: { increment: existing.quantity },
                },
                create: {
                    productId: existing.productId,
                    binId: existing.binId,
                    quantityOnHand: existing.quantity,
                },
            });

            return updated;
        });

        return adjustment;
    },

    async voidStockAdjustment(id: string, data: VoidStockAdjustmentInput) {
        const existing = await prisma.stockAdjustment.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new Error("Stock adjustment not found");
        }

        if (existing.status === AdjustmentStatus.VOIDED) {
            throw new Error("Adjustment is already voided");
        }

        const adjustment = await prisma.$transaction(async (tx) => {
            // If the adjustment was approved, reverse the inventory change
            if (existing.status === AdjustmentStatus.APPROVED) {
                await tx.inventory.update({
                    where: {
                        productId_binId: {
                            productId: existing.productId,
                            binId: existing.binId,
                        },
                    },
                    data: {
                        quantityOnHand: { decrement: existing.quantity },
                    },
                });
            }

            // Void the adjustment
            const updated = await tx.stockAdjustment.update({
                where: { id },
                data: {
                    status: AdjustmentStatus.VOIDED,
                    voidedById: data.voidedById,
                    voidedAt: new Date(),
                    voidReason: data.voidReason,
                },
                include: {
                    product: true,
                    bin: { include: { warehouse: true } },
                    createdBy: { select: { id: true, name: true, email: true } },
                    voidedBy: { select: { id: true, name: true, email: true } },
                },
            });

            return updated;
        });

        return adjustment;
    },

    async deleteStockAdjustment(id: string) {
        const existing = await prisma.stockAdjustment.findUnique({
            where: { id },
        });

        if (!existing) {
            throw new Error("Stock adjustment not found");
        }

        if (existing.status !== AdjustmentStatus.PENDING) {
            throw new Error("Only pending adjustments can be deleted");
        }

        const adjustment = await prisma.stockAdjustment.delete({
            where: { id },
        });
        return adjustment;
    },
};
