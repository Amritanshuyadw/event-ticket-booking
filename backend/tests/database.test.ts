
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";

describe("Database connection", () => {

    afterAll(async () => {
        await prisma.$disconnect();
    });

    it("should successfully retrieve users from the database", async () => {

        const users = await prisma.user.findMany();

        expect(Array.isArray(users)).toBe(true);

    });

});
