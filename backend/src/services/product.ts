import { prisma } from "../utils/prisma.js";
import { Decimal } from "@prisma/client/runtime/library";

interface createProductInput {
    sku: string;
    name: string;
    description: string;
    price: Decimal;
    weight: Decimal | null;
    category: string | null;
    isActive: boolean;
}

export const productService = {
    async createProduct(data: createProductInput) {
     const product = await prisma.product.create({
        data: {
            sku: data.sku,
            name: data.name,
            description: data.description,
            price: data.price,
            weight: data.weight,
            category: data.category,
            isActive: data.isActive
        }
     });

     return product;
    },
    async updateProduct(id: string, data: createProductInput) {
        const product = await prisma.product.update({
            where: { id },
            data
        });
        return product;
    }
}