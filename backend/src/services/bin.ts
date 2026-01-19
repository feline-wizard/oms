import { prisma } from "../utils/prisma.js";
import { BinZone, BinType } from "@prisma/client";

interface CreateBinInput {
    warehouseId: string;
    code: string;
    zone?: BinZone;
    type?: BinType;
    isActive?: boolean;
}

interface UpdateBinInput {
    code?: string;
    zone?: BinZone;
    type?: BinType;
    isActive?: boolean;
}

export const binService = {
    async createBin(data: CreateBinInput) {
        const bin = await prisma.bin.create({
            data: {
                warehouseId: data.warehouseId,
                code: data.code,
                zone: data.zone,
                type: data.type,
                isActive: data.isActive ?? true,
            },
            include: {
                warehouse: true,
            },
        });
        return bin;
    },

    async getBinById(id: string) {
        const bin = await prisma.bin.findUnique({
            where: { id },
            include: {
                warehouse: true,
            },
        });
        return bin;
    },

    async updateBin(id: string, data: UpdateBinInput) {
        const bin = await prisma.bin.update({
            where: { id },
            data,
            include: {
                warehouse: true,
            },
        });
        return bin;
    },

    async deleteBin(id: string) {
        const bin = await prisma.bin.delete({
            where: { id },
        });
        return bin;
    },
};
