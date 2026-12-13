import bcrypt from "bcryptjs";
import "dotenv/config";
import jwt from "jsonwebtoken";

import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/app-error.js";

interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

interface LoginInput {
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

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return secret;
}

// REGISTER USER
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

// LOGIN USER
export async function loginUser(input: LoginInput) {
    const email = input.email.toLowerCase();

    // Find the user using their email.
    const user = await prisma.user.findUnique({
        where: { email }
    });

    // Use the same error for an unknown email and wrong password.
    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    // Compare the submitted password against the saved hash.
    const passwordMatches = await bcrypt.compare(
        input.password,
        user.passwordHash
    );

    if (!passwordMatches) {
        throw new AppError("Invalid email or password", 401);
    }

    // Generate a signed JWT.
    const token = jwt.sign(
        {
            userId: user.id,
            role: user.role
        },
        getJwtSecret(),
        {
            expiresIn: "1h"
        }
    );

    // Never return the password hash.
    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt
        }
    };
}