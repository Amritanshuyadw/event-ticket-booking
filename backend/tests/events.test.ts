
import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../src/app.js";

const secret: string = process.env.JWT_SECRET ?? "";

if (!secret) {
  throw new Error("JWT_SECRET is not configured for tests");
}

function generateToken(role: "USER" | "ADMIN" = "USER") {
  return jwt.sign({ userId: 42, role }, secret, {
    expiresIn: "1h",
  });
}

function createEventPayload(eventCode = `EVT-${randomUUID()}`) {
  return {
    eventCode,
    name: "Tech Conference",
    venue: "Bengaluru",
    category: "Technology",
    dateTime: "2027-06-15T10:00:00.000Z",
    ticketPricePaise: 49900,
    seatsAvailable: 100,
  };
}

describe("POST /api/events", () => {
  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(createEventPayload());

    expect(response.status).toBe(401);
  });

  it("should reject normal users from creating events", async () => {
    const token = generateToken("USER");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(createEventPayload());

    expect(response.status).toBe(403);
  });

  it("should allow admins to create events", async () => {
    const token = generateToken("ADMIN");
    const payload = createEventPayload();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: payload.eventCode,
      name: payload.name,
      venue: payload.venue,
      ticketPricePaise: 49900,
      seatsAvailable: 100,
    });
  });

  it("should reject duplicate event codes", async () => {
    const token = generateToken("ADMIN");
    const payload = createEventPayload();

    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(secondResponse.status).toBe(409);
  });

  it("should reject invalid event details", async () => {
    const token = generateToken("ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "INVALID-EVENT",
        name: "",
        venue: "Bengaluru",
        category: "Technology",
        dateTime: "2027-06-15T10:00:00.000Z",
        ticketPricePaise: -100,
        seatsAvailable: 0,
      });

    expect(response.status).toBe(400);
  });
});


describe("GET /api/events", () => {
  it("should allow users to view events without authentication", async () => {
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(200);
    expect(response.body.events).toBeInstanceOf(Array);
  });

  it("should return upcoming events and exclude past events", async () => {
    const token = generateToken("ADMIN");

    const upcomingEvent = {
      ...createEventPayload(`EVT-UPCOMING-${randomUUID()}`),
      dateTime: "2027-06-15T10:00:00.000Z",
    };

    const pastEvent = {
      ...createEventPayload(`EVT-PAST-${randomUUID()}`),
      dateTime: "2026-01-15T10:00:00.000Z",
    };

    // Create both events using the admin endpoint.
    for (const payload of [upcomingEvent, pastEvent]) {
      const createResponse = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(payload);

      expect(createResponse.status).toBe(201);
    }

    // Retrieve upcoming events.
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(200);

    const events = (response.body.events ?? []) as Array<{
      eventCode: string;
    }>;

    const returnedCodes = events.map((event) => event.eventCode);

    expect(returnedCodes).toContain(upcomingEvent.eventCode);
    expect(returnedCodes).not.toContain(pastEvent.eventCode);
  });

  it("should return upcoming events sorted by date in ascending order", async () => {
    const token = generateToken("ADMIN");

    // Intentionally create events in an unsorted order.
    const eventPayloads = [
      {
        ...createEventPayload(`EVT-LATE-${randomUUID()}`),
        dateTime: "2027-12-15T10:00:00.000Z",
      },
      {
        ...createEventPayload(`EVT-EARLY-${randomUUID()}`),
        dateTime: "2027-03-15T10:00:00.000Z",
      },
      {
        ...createEventPayload(`EVT-MIDDLE-${randomUUID()}`),
        dateTime: "2027-07-15T10:00:00.000Z",
      },
    ];

    for (const payload of eventPayloads) {
      const createResponse = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(payload);

      expect(createResponse.status).toBe(201);
    }

    const response = await request(app).get("/api/events");

    expect(response.status).toBe(200);

    const events = (response.body.events ?? []) as Array<{
      eventCode: string;
    }>;

    const ourEventCodes = new Set(
      eventPayloads.map((event) => event.eventCode)
    );

    // Ignore events created by other tests.
    const returnedCodes = events
      .filter((event) => ourEventCodes.has(event.eventCode))
      .map((event) => event.eventCode);

    const expectedCodes = [...eventPayloads]
      .sort(
        (a, b) =>
          new Date(a.dateTime).getTime() -
          new Date(b.dateTime).getTime()
      )
      .map((event) => event.eventCode);

    expect(returnedCodes).toEqual(expectedCodes);
  });
});


describe("GET /api/events/search", () => {
  const token = generateToken("ADMIN");

  async function createSearchEvent(
    overrides: Partial<ReturnType<typeof createEventPayload>>
  ) {
    const payload = {
      ...createEventPayload(),
      name: "Backend Engineering Conference",
      venue: "Bengaluru",
      category: "Technology",
      dateTime: "2027-06-15T10:00:00.000Z",
      ticketPricePaise: 49900,
      ...overrides,
    };

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(response.status).toBe(201);

    return payload;
  }

  it("should search events by name", async () => {
    const event = await createSearchEvent({
      name: "Unique Backend Conference",
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({ name: "Unique Backend" });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });

  it("should filter events by venue", async () => {
    const event = await createSearchEvent({
      venue: "Hyderabad",
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({ venue: "Hyderabad" });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });

  it("should filter events by category", async () => {
    const event = await createSearchEvent({
      category: "Music",
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({ category: "Music" });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });

  it("should filter events by date range", async () => {
    const event = await createSearchEvent({
      dateTime: "2027-08-15T10:00:00.000Z",
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: "2027-08-01T00:00:00.000Z",
        endDate: "2027-08-31T23:59:59.999Z",
      });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });

  it("should filter events by minimum and maximum ticket price", async () => {
    const event = await createSearchEvent({
      ticketPricePaise: 30000,
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({
        minPricePaise: 20000,
        maxPricePaise: 40000,
      });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });

  it("should support combining multiple filters", async () => {
    const event = await createSearchEvent({
      name: "Unique Combined Search Event",
      venue: "Pune",
      category: "Technology",
      ticketPricePaise: 25000,
      dateTime: "2027-09-15T10:00:00.000Z",
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: "Unique Combined",
        venue: "Pune",
        category: "Technology",
        startDate: "2027-09-01T00:00:00.000Z",
        endDate: "2027-09-30T23:59:59.999Z",
        minPricePaise: 20000,
        maxPricePaise: 30000,
      });

    expect(response.status).toBe(200);

    const codes = response.body.events.map(
      (item: { eventCode: string }) => item.eventCode
    );

    expect(codes).toContain(event.eventCode);
  });
});


describe("PUT /api/events/:id", () => {
  const adminToken = generateToken("ADMIN");
  const userToken = generateToken("USER");

  async function createTestEvent() {
    const payload = createEventPayload();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    return response.body.event;
  }

  it("should allow admins to update an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Tech Conference" });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe("Updated Tech Conference");
  });

  it("should reject unauthenticated requests", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(401);
  });

  it("should reject normal users from updating events", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(403);
  });

  it("should return 404 when the event does not exist", async () => {
    const response = await request(app)
      .put("/api/events/999999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(404);
  });

  it("should reject invalid event updates", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ticketPricePaise: -100 });

    expect(response.status).toBe(400);
  });
});

describe("DELETE /api/events/:id", () => {
  const adminToken = generateToken("ADMIN");
  const userToken = generateToken("USER");

  async function createTestEvent() {
    const payload = createEventPayload();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    return response.body.event;
  }

  it("should allow admins to delete an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });

  it("should reject unauthenticated requests", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`);

    expect(response.status).toBe(401);
  });

  it("should reject normal users from deleting events", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });

  it("should return 404 when the event does not exist", async () => {
    const response = await request(app)
      .delete("/api/events/999999")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
  });
});
