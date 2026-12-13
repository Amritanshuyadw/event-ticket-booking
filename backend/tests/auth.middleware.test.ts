
import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";

import { authenticate, authorize } from "../src/middleware/auth.middleware.js";
import { errorHandler } from "../src/middleware/error.middleware.js";

const secret = process.env.JWT_SECRET!;

function generateToken(role: "USER" | "ADMIN" = "USER") {
  return jwt.sign({ userId: 42, role }, secret, { expiresIn: "1h" });
}

const app = express();

app.get("/protected", authenticate, (req, res) => {
  res.status(200).json({ user: req.user });
});

app.get("/admin", authenticate, authorize("ADMIN"), (req, res) => {
  res.status(200).json({ message: "Admin access granted" });
});

app.use(errorHandler);

describe("JWT Authentication Middleware", () => {
  it("rejects requests without a token", async () => {
    const response = await request(app).get("/protected");
    expect(response.status).toBe(401);
  });

  it("rejects malformed authorization headers", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Basic invalid-token");

    expect(response.status).toBe(401);
  });

  it("rejects invalid tokens", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("rejects expired tokens", async () => {
    const expiredToken = jwt.sign(
      { userId: 42, role: "USER" },
      secret,
      { expiresIn: -1 }
    );

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
  });

  it("allows requests with valid tokens", async () => {
    const token = generateToken();

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      userId: 42,
      role: "USER",
    });
  });
});

describe("Role-Based Authorization", () => {
  it("rejects normal users accessing admin endpoints", async () => {
    const token = generateToken("USER");

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it("allows administrators to access admin endpoints", async () => {
    const token = generateToken("ADMIN");

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
  });
});
