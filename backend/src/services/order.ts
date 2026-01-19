import { prisma } from "../utils/prisma.js";
import { OrderStatus, Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import {
    getTransition,
    getValidNextStatuses,
    isTerminalStatus,
    InventoryAction,
    TransitionConfig,
} from "../config/orderStateMachine.js";

interface OrderItemInput {
    productId: string;
    quantity: number;
    unitPrice: Decimal;
}

interface CreateOrderInput {
    customerId: string;
    shippingAddressId: string;
    warehouseId: string;
    notes?: string;
    items: OrderItemInput[];
}

interface StockValidationResult {
    isValid: boolean;
    errors: { productId: string; productName: string; requested: number; available: number }[];
}

interface UpdateStatusInput {
    orderId: string;
    newStatus: OrderStatus;
}

interface StatusTransitionError {
    code: "INVALID_TRANSITION" | "ORDER_NOT_FOUND" | "TERMINAL_STATUS";
    message: string;
    currentStatus?: OrderStatus;
    validNextStatuses?: OrderStatus[];
}

function generateOrderNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${timestamp}-${random}`;
}

async function handleInventoryAction(
    tx: Prisma.TransactionClient,
    action: InventoryAction,
    warehouseId: string,
    items: { productId: string; quantity: number }[]
): Promise<void> {
    if (action === InventoryAction.NONE) {
        return;
    }

    for (const item of items) {
        const updateData: Prisma.InventorySummaryUpdateInput = {};

        switch (action) {
            case InventoryAction.DEDUCT_ON_HAND:
                updateData.totalOnHand = { decrement: item.quantity };
                break;
            case InventoryAction.RELEASE_ALLOCATION:
                updateData.totalAllocated = { decrement: item.quantity };
                break;
            case InventoryAction.RELEASE_ALLOCATION_AND_RESTORE_ON_HAND:
                updateData.totalAllocated = { decrement: item.quantity };
                updateData.totalOnHand = { increment: item.quantity };
                break;
            case InventoryAction.FINALIZE_ALLOCATION:
                updateData.totalAllocated = { decrement: item.quantity };
                break;
        }

        await tx.inventorySummary.update({
            where: {
                productId_warehouseId: {
                    productId: item.productId,
                    warehouseId,
                },
            },
            data: updateData,
        });
    }
}

export const orderService = {
    async validateStock(
        warehouseId: string,
        items: OrderItemInput[]
    ): Promise<StockValidationResult> {
        const errors: StockValidationResult["errors"] = [];

        const productIds = items.map((item) => item.productId);

        // Get inventory summaries for all products in the warehouse
        const inventorySummaries = await prisma.inventorySummary.findMany({
            where: {
                warehouseId,
                productId: { in: productIds },
            },
            include: {
                product: { select: { id: true, name: true } },
            },
        });

        // Create a map for quick lookup
        const summaryMap = new Map(
            inventorySummaries.map((s) => [s.productId, s])
        );

        // Get product names for items without inventory
        const products = await prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, name: true },
        });
        const productMap = new Map(products.map((p) => [p.id, p]));

        for (const item of items) {
            const summary = summaryMap.get(item.productId);
            const product = productMap.get(item.productId);
            const productName = product?.name || "Unknown Product";

            if (!summary) {
                errors.push({
                    productId: item.productId,
                    productName,
                    requested: item.quantity,
                    available: 0,
                });
                continue;
            }

            const availableQuantity = summary.totalOnHand - summary.totalAllocated;

            if (availableQuantity < item.quantity) {
                errors.push({
                    productId: item.productId,
                    productName,
                    requested: item.quantity,
                    available: availableQuantity,
                });
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
        };
    },

    async createOrder(data: CreateOrderInput) {
        // Validate stock availability
        const validation = await this.validateStock(data.warehouseId, data.items);

        if (!validation.isValid) {
            throw {
                code: "INSUFFICIENT_STOCK",
                message: "Insufficient stock for one or more items",
                details: validation.errors,
            };
        }

        // Create order and allocate inventory in a transaction
        const order = await prisma.$transaction(async (tx) => {
            // Create the order
            const newOrder = await tx.order.create({
                data: {
                    orderNumber: generateOrderNumber(),
                    customerId: data.customerId,
                    shippingAddressId: data.shippingAddressId,
                    warehouseId: data.warehouseId,
                    notes: data.notes,
                    status: OrderStatus.PENDING,
                    orderItems: {
                        create: data.items.map((item) => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                        })),
                    },
                },
                include: {
                    customer: true,
                    shippingAddress: true,
                    warehouse: true,
                    orderItems: {
                        include: { product: true },
                    },
                },
            });

            // Allocate inventory for each item
            for (const item of data.items) {
                await tx.inventorySummary.update({
                    where: {
                        productId_warehouseId: {
                            productId: item.productId,
                            warehouseId: data.warehouseId,
                        },
                    },
                    data: {
                        totalAllocated: { increment: item.quantity },
                    },
                });
            }

            return newOrder;
        });

        return order;
    },

    async getOrderById(id: string) {
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                customer: true,
                shippingAddress: true,
                warehouse: true,
                orderItems: {
                    include: { product: true },
                },
            },
        });
        return order;
    },

    async updateStatus({ orderId, newStatus }: UpdateStatusInput) {
        const existing = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                orderItems: true,
            },
        });

        if (!existing) {
            const error: StatusTransitionError = {
                code: "ORDER_NOT_FOUND",
                message: "Order not found",
            };
            throw error;
        }

        if (isTerminalStatus(existing.status)) {
            const error: StatusTransitionError = {
                code: "TERMINAL_STATUS",
                message: `Order is in terminal status ${existing.status} and cannot be updated`,
                currentStatus: existing.status,
                validNextStatuses: [],
            };
            throw error;
        }

        const transition = getTransition(existing.status, newStatus);

        if (!transition) {
            const validStatuses = getValidNextStatuses(existing.status);
            const error: StatusTransitionError = {
                code: "INVALID_TRANSITION",
                message: `Cannot transition from ${existing.status} to ${newStatus}`,
                currentStatus: existing.status,
                validNextStatuses: validStatuses,
            };
            throw error;
        }

        const order = await prisma.$transaction(async (tx) => {
            // Handle inventory action
            if (existing.warehouseId && transition.inventoryAction !== InventoryAction.NONE) {
                await handleInventoryAction(
                    tx,
                    transition.inventoryAction,
                    existing.warehouseId,
                    existing.orderItems.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                    }))
                );
            }

            // Build update data
            const updateData: Prisma.OrderUpdateInput = {
                status: newStatus,
            };

            // Set timestamp if defined in transition
            if (transition.timestampField) {
                updateData[transition.timestampField] = new Date();
            }

            // Update order status
            const updatedOrder = await tx.order.update({
                where: { id: orderId },
                data: updateData,
                include: {
                    customer: true,
                    shippingAddress: true,
                    warehouse: true,
                    orderItems: {
                        include: { product: true },
                    },
                },
            });

            return updatedOrder;
        });

        return order;
    },

    async cancelOrder(id: string) {
        return this.updateStatus({ orderId: id, newStatus: OrderStatus.CANCELLED });
    },
};
