import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

const secret: string = process.env.JWT_SECRET ?? "";

if (!secret) {
  throw new Error("JWT_SECRET is not configured for tests");
}

function generateToken(role: "USER" | "ADMIN") {
  return jwt.sign(
    { userId: 1, role },
    secret,
    { expiresIn: "1h" }
  );
}

async function createTestEvent() {
  return prisma.event.create({
    data: {
      eventCode: `EVT-${randomUUID()}`,
      name: "Tech Conference",
      venue: "Bengaluru",
      category: "Technology",
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPricePaise: 49900,
      seatsAvailable: 10,
    },
  });
}

describe("POST /api/events/:id/add-seats", () => {
  it("allows an admin to add seats to an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${generateToken("ADMIN")}`)
      .send({ additionalSeats: 20 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(30);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(30);
  });

  it("rejects a normal user from adding seats", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${generateToken("USER")}`)
      .send({ additionalSeats: 20 });

    expect(response.status).toBe(403);
  });

  it("rejects invalid additional seat quantities", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${generateToken("ADMIN")}`)
      .send({ additionalSeats: 0 });

    expect(response.status).toBe(400);
  });
});