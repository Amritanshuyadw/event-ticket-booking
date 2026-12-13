
import "dotenv/config";
import { defineConfig } from "prisma/config";

// Read the database URL from environment variables.
const databaseUrl = process.env["DATABASE_URL"];

// Ensure the database URL exists.
if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured. Check your .env file.");
}

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations",
    },
    datasource: {
        url: databaseUrl,
    },
});
