import type { Request, Response } from "express";
import { userService } from "../services/user.js";

export const userController = {
  async createUser(req: Request, res: Response) {
    try {
      const { email, name, password, role } = req.body;

      if (!email || !name || !password) {
        res.status(400).json({
          error: "Missing required fields: email, name, password",
        });
        return;
      }

      const user = await userService.createUser({
        email,
        name,
        password,
        role,
      });

      res.status(201).json(user);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes("Unique constraint")
      ) {
        res.status(409).json({ error: "Email already exists" });
        return;
      }
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  },
};
