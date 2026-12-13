import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { registerUser } from "../services/auth.service.js";

const registerSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().trim().email("Invalid email address")
        .transform(value => value.toLowerCase()),
    password: z.string().min(8, "Password must contain at least 8 characters")
});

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