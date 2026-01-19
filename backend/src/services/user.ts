import bcrypt from "bcrypt";
import { prisma } from "../utils/prisma.js";
import type { Role } from "@prisma/client";

interface CreateUserInput {
  email: string;
  name: string;
  password: string;
  role?: Role;
}

export const userService = {
  async createUser(data: CreateUserInput) {
    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        password: hashedPassword,
        role: data.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  },
};
