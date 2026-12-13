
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

describe("POST /api/events/:id/book", () => {
  it("books tickets and decreases available seats", async () => {
    // 1. Create a test user
    const user = await prisma.user.create({
      data: {
        name: "Test User",
        email: `booking-${randomUUID()}@test.com`,
        passwordHash: "test-password-hash",
      },
    });

    // 2. Create an upcoming event
    const event = await prisma.event.create({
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

    // 3. Generate JWT
    const token = jwt.sign(
      { userId: user.id, role: "USER" },
      secret,
      { expiresIn: "1h" }
    );

    // 4. Book 2 tickets
    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 2 });

    // 5. Check response
    expect(response.status).toBe(201);

    // 6. Check available seats
    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(8);

    // 7. Check saved booking
    const booking = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        eventId: event.id,
      },
    });

    expect(booking).not.toBeNull();
    expect(booking?.tickets).toBe(2);
    expect(booking?.ticketPriceAtBooking).toBe(49900);
    expect(booking?.totalPricePaise).toBe(99800);
    expect(booking?.status).toBe("CONFIRMED");
  });
});


  it("rejects booking when available seats are insufficient", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Test User",
        email: `booking-${randomUUID()}@test.com`,
        passwordHash: "test-password-hash",
      },
    });

    const event = await prisma.event.create({
      data: {
        eventCode: `EVT-${randomUUID()}`,
        name: "Tech Conference",
        venue: "Bengaluru",
        category: "Technology",
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPricePaise: 49900,
        seatsAvailable: 1,
      },
    });

    const token = jwt.sign(
      { userId: user.id, role: "USER" },
      secret,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(409);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(1);

    const booking = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        eventId: event.id,
      },
    });

    expect(booking).toBeNull();
  });

  it("rejects booking when ticket quantity is invalid", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Test User",
        email: `booking-${randomUUID()}@test.com`,
        passwordHash: "test-password-hash",
      },
    });

    const event = await prisma.event.create({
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

    const token = jwt.sign(
      { userId: user.id, role: "USER" },
      secret,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 0 });

    expect(response.status).toBe(400);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(10);

    const booking = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        eventId: event.id,
      },
    });

    expect(booking).toBeNull();
  });
