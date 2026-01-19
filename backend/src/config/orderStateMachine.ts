import { OrderStatus } from "@prisma/client";

export enum InventoryAction {
    NONE = "NONE",
    DEDUCT_ON_HAND = "DEDUCT_ON_HAND",
    RELEASE_ALLOCATION = "RELEASE_ALLOCATION",
    RELEASE_ALLOCATION_AND_RESTORE_ON_HAND = "RELEASE_ALLOCATION_AND_RESTORE_ON_HAND",
    FINALIZE_ALLOCATION = "FINALIZE_ALLOCATION",
}

export interface TransitionConfig {
    from: OrderStatus;
    to: OrderStatus;
    timestampField?: "pickedAt" | "packedAt" | "shippedAt" | "deliveredAt";
    inventoryAction: InventoryAction;
}

export const ORDER_TRANSITIONS = new Map<string, TransitionConfig>([
    // PENDING transitions
    [
        `${OrderStatus.PENDING}_${OrderStatus.PROCESSING}`,
        {
            from: OrderStatus.PENDING,
            to: OrderStatus.PROCESSING,
            inventoryAction: InventoryAction.NONE,
        },
    ],
    [
        `${OrderStatus.PENDING}_${OrderStatus.CANCELLED}`,
        {
            from: OrderStatus.PENDING,
            to: OrderStatus.CANCELLED,
            inventoryAction: InventoryAction.RELEASE_ALLOCATION,
        },
    ],

    // PROCESSING transitions
    [
        `${OrderStatus.PROCESSING}_${OrderStatus.PICKED}`,
        {
            from: OrderStatus.PROCESSING,
            to: OrderStatus.PICKED,
            timestampField: "pickedAt",
            inventoryAction: InventoryAction.DEDUCT_ON_HAND,
        },
    ],
    [
        `${OrderStatus.PROCESSING}_${OrderStatus.CANCELLED}`,
        {
            from: OrderStatus.PROCESSING,
            to: OrderStatus.CANCELLED,
            inventoryAction: InventoryAction.RELEASE_ALLOCATION,
        },
    ],

    // PICKED transitions
    [
        `${OrderStatus.PICKED}_${OrderStatus.PACKED}`,
        {
            from: OrderStatus.PICKED,
            to: OrderStatus.PACKED,
            timestampField: "packedAt",
            inventoryAction: InventoryAction.NONE,
        },
    ],
    [
        `${OrderStatus.PICKED}_${OrderStatus.CANCELLED}`,
        {
            from: OrderStatus.PICKED,
            to: OrderStatus.CANCELLED,
            inventoryAction: InventoryAction.RELEASE_ALLOCATION_AND_RESTORE_ON_HAND,
        },
    ],

    // PACKED transitions
    [
        `${OrderStatus.PACKED}_${OrderStatus.SHIPPED}`,
        {
            from: OrderStatus.PACKED,
            to: OrderStatus.SHIPPED,
            timestampField: "shippedAt",
            inventoryAction: InventoryAction.NONE,
        },
    ],
    [
        `${OrderStatus.PACKED}_${OrderStatus.CANCELLED}`,
        {
            from: OrderStatus.PACKED,
            to: OrderStatus.CANCELLED,
            inventoryAction: InventoryAction.RELEASE_ALLOCATION_AND_RESTORE_ON_HAND,
        },
    ],

    // SHIPPED transitions
    [
        `${OrderStatus.SHIPPED}_${OrderStatus.DELIVERED}`,
        {
            from: OrderStatus.SHIPPED,
            to: OrderStatus.DELIVERED,
            timestampField: "deliveredAt",
            inventoryAction: InventoryAction.FINALIZE_ALLOCATION,
        },
    ],
]);

export function getTransitionKey(from: OrderStatus, to: OrderStatus): string {
    return `${from}_${to}`;
}

export function getTransition(from: OrderStatus, to: OrderStatus): TransitionConfig | undefined {
    return ORDER_TRANSITIONS.get(getTransitionKey(from, to));
}

export function getValidNextStatuses(from: OrderStatus): OrderStatus[] {
    const validStatuses: OrderStatus[] = [];

    for (const [, config] of ORDER_TRANSITIONS) {
        if (config.from === from) {
            validStatuses.push(config.to);
        }
    }

    return validStatuses;
}

export function isTerminalStatus(status: OrderStatus): boolean {
    return status === OrderStatus.DELIVERED || status === OrderStatus.CANCELLED;
}
