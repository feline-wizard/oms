import bcrypt from "bcrypt";
import { prisma } from  "../utils/prisma.js";
import { generateToken } from "../utils/auth.js";
import type { Request, Response } from "express";

export const authController = {
 async register (req: Request, res: Response) {
    const body = req.body;
    const { name, email, password } = body;

    // Check if user exists
    const userExists = await prisma.user.findUnique({
        where: {
            email
        }
    })

    if(userExists){
        return res.status(400).json({
            error: "User already exists"
        })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword
        }
    })

    const token = generateToken(user.id, res);

    res.status(201).json({
        message: "User created",
        data: {
            user,
            token
        }
    })
 },

 async login (req: Request, res: Response) {
    const { email, password } = req.body;

    // Check if user exists
    const user = await prisma.user.findUnique({
        where: {
            email
        }
    })

    if(!user){
        return res.status(400).json({
            error: "User not found"
        })
    }

    // Check if password is correct
    const isMatch = await bcrypt.compare(password, user.password);

    if(!isMatch){
        return res.status(400).json({
            error: "Invalid credentials"
        })
    }

    const token = generateToken(user.id, res);

    res.status(200).json({
        message: "User logged in",
       data: {
         user,
         token
       }
    })
 },

 async logout (req: Request, res: Response) {
    res.cookie("jwt", "", {
        expires: new Date(0),
        httpOnly: true
    })

    return res.status(200).json({
        message: "User logged out"
    })
}
}