import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import app from "../app";
import { pool } from "../config/db";

const bookingRequest = {
  userId: "test-user-123",
  idempotencyKey: "test-booking-001",
  items: [
    {
      tier: "VIP",
      quantity: 2,
    },
  ],
  paymentResult: "SUCCESS",
};

describe("Booking API", () => {
  beforeAll(async () => {
    // Check that the test database is reachable.
    await pool.query("SELECT 1");
  });

  beforeEach(async () => {
    // Remove previous bookings and their items.
    await pool.query("TRUNCATE TABLE bookings CASCADE");

    // Restore inventory before every test.
    await pool.query(`
      UPDATE ticket_inventory
      SET available_quantity = total_quantity
    `);
  });

  afterAll(async () => {
    await pool.end();
  });

  // 1. Successful booking
  it("should successfully create a booking", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .send(bookingRequest);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBeDefined();

    // VIP inventory should decrease from 100 to 98.
    const inventory = await pool.query(
      "SELECT available_quantity FROM ticket_inventory WHERE tier = 'VIP'",
    );

    expect(inventory.rows[0].available_quantity).toBe(98);

    // A booking should have been created.
    const bookings = await pool.query("SELECT * FROM bookings");

    expect(bookings.rowCount).toBe(1);
  });

  // 2. Duplicate request / idempotency
  it("should not create duplicate bookings for the same idempotency key", async () => {
    const firstResponse = await request(app)
      .post("/api/bookings")
      .send(bookingRequest);

    const secondResponse = await request(app)
      .post("/api/bookings")
      .send(bookingRequest);

    expect(firstResponse.status).toBe(201);
    expect(secondResponse.status).toBe(201);

    // Both requests should return the same booking.
    expect(secondResponse.body.data.id).toBe(firstResponse.body.data.id);

    // Only one booking should exist.
    const bookings = await pool.query("SELECT * FROM bookings");

    expect(bookings.rowCount).toBe(1);

    // Inventory should only be deducted once.
    const inventory = await pool.query(
      "SELECT available_quantity FROM ticket_inventory WHERE tier = 'VIP'",
    );

    expect(inventory.rows[0].available_quantity).toBe(98);
  });

  // 3. Concurrent booking / prevent overselling
  it("should prevent two users from booking the last available ticket", async () => {
    // Leave only one VIP ticket available.
    await pool.query(`
      UPDATE ticket_inventory
      SET available_quantity = 1
      WHERE tier = 'VIP'
    `);

    const userA = {
      ...bookingRequest,
      userId: "user-A",
      idempotencyKey: "concurrent-booking-A",
      items: [{ tier: "VIP", quantity: 1 }],
    };

    const userB = {
      ...bookingRequest,
      userId: "user-B",
      idempotencyKey: "concurrent-booking-B",
      items: [{ tier: "VIP", quantity: 1 }],
    };

    // Send both requests at the same time.
    const responses = await Promise.all([
      request(app).post("/api/bookings").send(userA),
      request(app).post("/api/bookings").send(userB),
    ]);

    // Exactly one request should succeed.
    const successfulRequests = responses.filter(
      (response) => response.status === 201,
    );

    expect(successfulRequests).toHaveLength(1);

    // Only one booking should exist.
    const bookings = await pool.query("SELECT * FROM bookings");

    expect(bookings.rowCount).toBe(1);

    // No tickets should remain.
    const inventory = await pool.query(
      "SELECT available_quantity FROM ticket_inventory WHERE tier = 'VIP'",
    );

    expect(inventory.rows[0].available_quantity).toBe(0);
  });

  // 4. Payment failure / transaction rollback
  it("should restore inventory when payment fails", async () => {
    const response = await request(app)
      .post("/api/bookings")
      .send({
        ...bookingRequest,
        idempotencyKey: "failed-payment-001",
        paymentResult: "FAILURE",
      });

    expect(response.body.success).toBe(false);

    // No booking should have been saved.
    const bookings = await pool.query("SELECT * FROM bookings");

    expect(bookings.rowCount).toBe(0);

    // Inventory should remain unchanged.
    const inventory = await pool.query(
      "SELECT available_quantity FROM ticket_inventory WHERE tier = 'VIP'",
    );

    expect(inventory.rows[0].available_quantity).toBe(100);
  });
});
