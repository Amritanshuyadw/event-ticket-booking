import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

import {
    registerUser,
    loginUser
} from "../services/auth.service.js";

// Registration validation
const registerSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().trim().email("Invalid email address")
        .transform(value => value.toLowerCase()),
    password: z.string().min(8, "Password must contain at least 8 characters")
});

// Login validation
const loginSchema = z.object({
    email: z.string().trim().email("Invalid email address")
        .transform(value => value.toLowerCase()),
    password: z.string().min(1, "Password is required")
});

// REGISTER CONTROLLER
export async function register(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {

    // Validate incoming request data.
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
        res.status(400).json({
            message: "Invalid request data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });

        return;
    }

    try {
        const user = await registerUser(validation.data);

        res.status(201).json({
            user
        });

    } catch (error) {
        next(error);
    }
}

// LOGIN CONTROLLER
export async function login(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {

    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
        res.status(400).json({
            message: "Invalid request data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });

        return;
    }

    try {
        const result = await loginUser(validation.data);

        res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}