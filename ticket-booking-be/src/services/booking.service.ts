
import { randomUUID } from "crypto";
import type { PoolClient } from "pg";

import { pool } from "../config/db";
import {
  BookingRequest,
  BookingResponse,
} from "../lib/types/booking.types";
import { processPayment } from "./payment.service";

type BookingItemRequest = BookingRequest["items"][number];

type InventoryRow = {
  id: string;
  tier: BookingItemRequest["tier"];
  price: string | number;
  total_quantity: number;
  available_quantity: number;
};

type BookingRecord = {
  id: string;
  user_id: string;
  total_amount: string | number;
  status: "CONFIRMED";
  created_at: Date;
};


const validateBookingRequest = (items: BookingItemRequest[]) => {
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

  const uniqueTiers = new Set(items.map((item) => item.tier));

  if (uniqueTiers.size !== items.length) {
    throw new Error("Duplicate ticket tiers are not allowed");
  }
};

const acquireIdempotencyLock = async (
  client: PoolClient,
  idempotencyKey: string,
) => {
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
    [idempotencyKey],
  );
};

const getExistingBooking = async (
  client: PoolClient,
  request: BookingRequest,
): Promise<BookingResponse | null> => {
  const { userId, idempotencyKey, items } = request;

  const result = await client.query<BookingRecord>(
    "SELECT * FROM bookings WHERE idempotency_key = $1",
    [idempotencyKey],
  );

  if (!result.rows.length) {
    return null;
  }

  const booking = result.rows[0];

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

  // Compare the original booking with the new request.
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
};

const getAvailableInventory = async (
  client: PoolClient,
  items: BookingItemRequest[],
): Promise<InventoryRow[]> => {
  const result = await client.query<InventoryRow>(
    `SELECT *
     FROM ticket_inventory
     WHERE tier = ANY($1::varchar[])
     ORDER BY tier
     FOR UPDATE`,
    [items.map((item) => item.tier)],
  );

  if (result.rows.length !== items.length) {
    throw new Error("Invalid ticket tier");
  }

  return result.rows;
};

const calculateTotalAmount = (
  items: BookingItemRequest[],
  inventory: InventoryRow[],
): number => {
  let totalAmount = 0;

  for (const item of items) {
    const ticket = inventory.find(
      (row) => row.tier === item.tier,
    );

    if (!ticket || ticket.available_quantity < item.quantity) {
      throw new Error(`Insufficient ${item.tier} tickets`);
    }

    totalAmount += Number(ticket.price) * item.quantity;
  }

  return totalAmount;
};

const createBookingRecord = async (
  client: PoolClient,
  request: BookingRequest,
  totalAmount: number,
): Promise<BookingRecord> => {
  const bookingId = randomUUID();

  const result = await client.query<BookingRecord>(
    `INSERT INTO bookings
     (id, user_id, idempotency_key, total_amount, status)
     VALUES ($1, $2, $3, $4, 'CONFIRMED')
     RETURNING id, user_id, total_amount, status, created_at`,
    [
      bookingId,
      request.userId,
      request.idempotencyKey,
      totalAmount,
    ],
  );

  return result.rows[0];
};

const reserveTickets = async (
  client: PoolClient,
  bookingId: string,
  items: BookingItemRequest[],
  inventory: InventoryRow[],
) => {
  for (const item of items) {
    const ticket = inventory.find(
      (row) => row.tier === item.tier,
    );

    if (!ticket) {
      throw new Error(`Invalid ticket tier: ${item.tier}`);
    }

    // Deduct inventory.
    const updateResult = await client.query(
      `UPDATE ticket_inventory
       SET available_quantity = available_quantity - $1,
           updated_at = NOW()
       WHERE id = $2
         AND available_quantity >= $1`,
      [item.quantity, ticket.id],
    );

    if (updateResult.rowCount !== 1) {
      throw new Error(`Insufficient ${item.tier} tickets`);
    }

    // Create booking item.
    await client.query(
      `INSERT INTO booking_items
       (booking_id, inventory_id, quantity, unit_price)
       VALUES ($1, $2, $3, $4)`,
      [bookingId, ticket.id, item.quantity, ticket.price],
    );
  }
};

const mapBookingResponse = (
  booking: BookingRecord,
  items: BookingItemRequest[],
  inventory: InventoryRow[],
): BookingResponse => {
  return {
    id: booking.id,
    userId: booking.user_id,
    totalAmount: Number(booking.total_amount),
    status: booking.status,
    items: items.map((item) => {
      const ticket = inventory.find(
        (row) => row.tier === item.tier,
      )!;

      return {
        tier: item.tier,
        quantity: item.quantity,
        unitPrice: Number(ticket.price),
      };
    }),
    createdAt: booking.created_at,
  };
};


export const createBooking = async (
  request: BookingRequest,
): Promise<BookingResponse> => {
  const {
    idempotencyKey,
    items,
    paymentResult = "SUCCESS",
  } = request;

  validateBookingRequest(items);

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Prevent duplicate simultaneous requests.
    await acquireIdempotencyLock(client, idempotencyKey);

    // Check whether this booking already exists.
    const existingBooking = await getExistingBooking(
      client,
      request,
    );

    if (existingBooking) {
      await client.query("COMMIT");
      transactionStarted = false;

      return existingBooking;
    }

    // Lock inventory and calculate booking total.
    const inventory = await getAvailableInventory(client, items);

    const totalAmount = calculateTotalAmount(items, inventory);

    // Create the booking record.
    const booking = await createBookingRecord(
      client,
      request,
      totalAmount,
    );

    // Deduct inventory and create booking items.
    await reserveTickets(
      client,
      booking.id,
      items,
      inventory,
    );

    // Process simulated payment.
    await processPayment(totalAmount, paymentResult);

    // Commit all database changes.
    await client.query("COMMIT");
    transactionStarted = false;

    return mapBookingResponse(booking, items, inventory);

  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    throw error;
  } finally {
    client.release();
  }
};
