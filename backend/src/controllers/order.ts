import type { Request, Response } from "express";
import { OrderStatus } from "@prisma/client";
import { orderService } from "../services/order.js";
import { prisma } from "../utils/prisma.js";
import {
    applyOffsetPagination,
    buildOffsetResult,
    buildWhereClause,
    buildSearch,
} from "../utils/pagination.js";

function handleStatusUpdateError(error: any, res: Response) {
    if (error.code === "ORDER_NOT_FOUND") {
        return res.status(404).json({ error: error.message });
    }

    if (error.code === "INVALID_TRANSITION" || error.code === "TERMINAL_STATUS") {
        return res.status(400).json({
            error: error.message,
            currentStatus: error.currentStatus,
            validNextStatuses: error.validNextStatuses,
        });
    }

    console.error("Error updating order status:", error);
    return res.status(500).json({ error: "Internal server error" });
}

export const orderController = {
    async createOrder(req: Request, res: Response) {
        try {
            const { customerId, shippingAddressId, warehouseId, notes, items } = req.body;

            if (!customerId || !shippingAddressId || !warehouseId || !items || !Array.isArray(items) || items.length === 0) {
                return res.status(400).json({
                    error: "customerId, shippingAddressId, warehouseId, and items are required",
                });
            }

            // Validate items structure
            for (const item of items) {
                if (!item.productId || !item.quantity || !item.unitPrice) {
                    return res.status(400).json({
                        error: "Each item must have productId, quantity, and unitPrice",
                    });
                }
                if (item.quantity <= 0) {
                    return res.status(400).json({
                        error: "Item quantity must be greater than 0",
                    });
                }
            }

            const order = await orderService.createOrder({
                customerId,
                shippingAddressId,
                warehouseId,
                notes,
                items,
            });

            res.status(201).json(order);
        } catch (error: any) {
            console.error("Error creating order:", error);

            if (error.code === "INSUFFICIENT_STOCK") {
                return res.status(400).json({
                    error: error.message,
                    details: error.details,
                });
            }

            if (error.code === "P2003") {
                return res.status(400).json({
                    error: "Invalid customerId, shippingAddressId, warehouseId, or productId",
                });
            }

            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async listOrders(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const search = buildSearch(req.query.q as string, {
                contains: ["orderNumber"],
            });

            const filters = buildWhereClause(req.query, [
                "customerId",
                "warehouseId",
                "status",
            ]);
            const where = { AND: [search, filters].filter(Boolean) };
            const { skip, take } = applyOffsetPagination({ page, limit });

            const [items, total] = await prisma.$transaction([
                prisma.order.findMany({
                    where,
                    skip,
                    take,
                    orderBy: { createdAt: "desc" },
                    include: {
                        customer: true,
                        warehouse: true,
                        orderItems: {
                            include: { product: true },
                        },
                    },
                }),
                prisma.order.count({ where }),
            ]);

            return res.status(200).json(buildOffsetResult(items, total, { page, limit }));
        } catch (error) {
            console.error("Error listing orders:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async getOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.getOrderById(id);

            if (!order) {
                return res.status(404).json({ error: "Order not found" });
            }

            res.status(200).json(order);
        } catch (error) {
            console.error("Error getting order:", error);
            return res.status(500).json({ error: "Internal server error" });
        }
    },

    async cancelOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.cancelOrder(id);
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async updateStatus(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { status } = req.body;

            if (!status) {
                return res.status(400).json({ error: "status is required" });
            }

            if (!Object.values(OrderStatus).includes(status)) {
                return res.status(400).json({
                    error: "Invalid status value",
                    validStatuses: Object.values(OrderStatus),
                });
            }

            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: status as OrderStatus,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async processOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: OrderStatus.PROCESSING,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async pickOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: OrderStatus.PICKED,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async packOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: OrderStatus.PACKED,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async shipOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: OrderStatus.SHIPPED,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },

    async deliverOrder(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const order = await orderService.updateStatus({
                orderId: id,
                newStatus: OrderStatus.DELIVERED,
            });
            res.status(200).json(order);
        } catch (error: any) {
            return handleStatusUpdateError(error, res);
        }
    },
};
