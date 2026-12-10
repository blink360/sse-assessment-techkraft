import { randomUUID } from "crypto";
import { pool } from "../config/db";
import { BookingRequest, BookingResponse } from "../lib/types/booking.types";
import { processPayment } from "./payment.service";

export const createBooking = async (
  request: BookingRequest,
): Promise<BookingResponse> => {
  const { userId, idempotencyKey, items, paymentResult = "SUCCESS" } = request;

  if (!items.length) {
    throw new Error("At least one ticket is required");
  }

  for (const item of items) {
    if (!["VIP", "FRONT_ROW", "GA"].includes(item.tier)) {
      throw new Error("Invalid ticket tier");
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Invalid ticket quantity");
    }
  }

  if (new Set(items.map((item) => item.tier)).size !== items.length) {
    throw new Error("Duplicate ticket tiers are not allowed");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Prevent simultaneous requests with the same idempotency key.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
      [idempotencyKey],
    );

    // Return the original booking if this request was already processed.
    const existing = await client.query(
      "SELECT * FROM bookings WHERE idempotency_key = $1",
      [idempotencyKey],
    );

    if (existing.rows.length > 0) {
      const booking = existing.rows[0];

      if (booking.user_id !== userId) {
        throw new Error("Idempotency key belongs to another user");
      }

      const existingItems = await client.query(
        `SELECT ti.tier, bi.quantity, bi.unit_price
         FROM booking_items bi
         JOIN ticket_inventory ti ON ti.id = bi.inventory_id
         WHERE bi.booking_id = $1`,
        [booking.id],
      );

      const matches =
        existingItems.rows.length === items.length &&
        items.every((item) =>
          existingItems.rows.some(
            (existingItem) =>
              existingItem.tier === item.tier &&
              existingItem.quantity === item.quantity,
          ),
        );

      if (!matches) {
        throw new Error("Idempotency key reused with different items");
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return {
        id: booking.id,
        userId: booking.user_id,
        totalAmount: Number(booking.total_amount),
        status: booking.status,
        items: existingItems.rows.map((item) => ({
          tier: item.tier,
          quantity: item.quantity,
          unitPrice: Number(item.unit_price),
        })),
        createdAt: booking.created_at,
      };
    }

    // Lock inventory rows to prevent concurrent overselling.
    const inventory = await client.query(
      `SELECT *
       FROM ticket_inventory
       WHERE tier = ANY($1::varchar[])
       ORDER BY tier
       FOR UPDATE`,
      [items.map((item) => item.tier)],
    );

    if (inventory.rows.length !== items.length) {
      throw new Error("Invalid ticket tier");
    }

    // Check availability and calculate total amount.
    let totalAmount = 0;

    for (const item of items) {
      const ticket = inventory.rows.find((row) => row.tier === item.tier);

      if (!ticket || ticket.available_quantity < item.quantity) {
        throw new Error(`Insufficient ${item.tier} tickets`);
      }

      totalAmount += Number(ticket.price) * item.quantity;
    }

    const bookingId = randomUUID();

    // First, create the booking record.
    await client.query(
      `INSERT INTO bookings
       (id, user_id, idempotency_key, total_amount, status)
       VALUES ($1, $2, $3, $4, 'CONFIRMED')`,
      [bookingId, userId, idempotencyKey, totalAmount],
    );

    // Then deduct inventory and create booking items.
    for (const item of items) {
      const ticket = inventory.rows.find((row) => row.tier === item.tier)!;

      const updateResult = await client.query(
        `UPDATE ticket_inventory
         SET available_quantity = available_quantity - $1,
             updated_at = NOW()
         WHERE id = $2
           AND available_quantity >= $1`,
        [item.quantity, ticket.id],
      );

      if (updateResult.rowCount === 0) {
        throw new Error(`Insufficient ${item.tier} tickets`);
      }

      await client.query(
        `INSERT INTO booking_items
         (booking_id, inventory_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [bookingId, ticket.id, item.quantity, ticket.price],
      );
    }

    // Simulated payment. Failure rolls back the transaction.
    await processPayment(totalAmount, paymentResult);

    // Commit the booking and inventory changes.
    await client.query("COMMIT");
    transactionStarted = false;

    const booking: BookingResponse = {
      id: bookingId,
      userId,
      totalAmount,
      status: "CONFIRMED",
      items: items.map((item) => {
        const ticket = inventory.rows.find((row) => row.tier === item.tier)!;

        return {
          tier: item.tier,
          quantity: item.quantity,
          unitPrice: Number(ticket.price),
        };
      }),
      createdAt: new Date(),
    };
    return booking;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    throw error;
  } finally {
    client.release();
  }
};
