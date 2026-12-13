import bcrypt from "bcryptjs";

import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/app-error.js";

interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

function isUniqueConstraintError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
    );
}

export async function registerUser(input: RegisterInput) {
    const email = input.email.toLowerCase();

    // Check whether the email is already registered.
    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw new AppError("Email is already registered", 409);
    }

    // Hash the password before storing it.
    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
        const user = await prisma.user.create({
            data: {
                name: input.name,
                email,
                passwordHash
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        });

        return user;

    } catch (error) {
        // Handles duplicate email even when two requests arrive together.
        if (isUniqueConstraintError(error)) {
            throw new AppError("Email is already registered", 409);
        }

        throw error;
    }
}