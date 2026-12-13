
import {
    afterAll,
    beforeEach,
    describe,
    expect,
    it
} from "vitest";

import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

const validUser = {
    name: "Rahul",
    email: "rahul.test@example.com",
    password: "StrongPass123!"
};

describe("Authentication APIs", () => {

    beforeEach(async () => {
        await prisma.booking.deleteMany();
        await prisma.event.deleteMany();
        await prisma.user.deleteMany();
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    describe("POST /api/auth/register", () => {

        it("should register a new user successfully", async () => {

            const response = await request(app)
                .post("/api/auth/register")
                .send(validUser);

            expect(response.status).toBe(201);

            expect(response.body.user).toMatchObject({
                name: validUser.name,
                email: validUser.email,
                role: "USER"
            });

            expect(response.body.user)
                .not.toHaveProperty("passwordHash");

            const savedUser = await prisma.user.findUnique({
                where: { email: validUser.email }
            });

            expect(savedUser).not.toBeNull();
            expect(savedUser?.passwordHash)
                .not.toBe(validUser.password);

        });

        it("should reject duplicate email registration", async () => {

            await request(app)
                .post("/api/auth/register")
                .send(validUser);

            const response = await request(app)
                .post("/api/auth/register")
                .send(validUser);

            expect(response.status).toBe(409);

        });

        it("should reject invalid email addresses", async () => {

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    ...validUser,
                    email: "invalid-email"
                });

            expect(response.status).toBe(400);

        });

        it("should not allow a user to register as admin", async () => {

            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    ...validUser,
                    email: "another.user@example.com",
                    role: "ADMIN"
                });

            expect(response.status).toBe(201);
            expect(response.body.user.role).toBe("USER");

        });

    });

    describe("POST /api/auth/login", () => {

        it("should login with valid credentials", async () => {

            await request(app)
                .post("/api/auth/register")
                .send(validUser);

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: validUser.email,
                    password: validUser.password
                });

            expect(response.status).toBe(200);

            expect(response.body.token).toBeDefined();
            expect(response.body.user.email)
                .toBe(validUser.email);

        });

        it("should reject incorrect passwords", async () => {

            await request(app)
                .post("/api/auth/register")
                .send(validUser);

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: validUser.email,
                    password: "WrongPassword123!"
                });

            expect(response.status).toBe(401);

        });

        it("should reject login for an unregistered email", async () => {

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "unknown@example.com",
                    password: "Password123!"
                });

            expect(response.status).toBe(401);

        });

    });

});
