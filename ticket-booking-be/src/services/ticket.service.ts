import { pool } from "../config/db";
import { TicketInventory } from "../lib/types/booking.types";

export const getAllTickets = async (): Promise<TicketInventory[]> => {
  const result = await pool.query<TicketInventory>(
    `SELECT
       id,
       tier,
       price,
       total_quantity,
       available_quantity
     FROM ticket_inventory
     ORDER BY
       CASE tier
         WHEN 'VIP' THEN 1
         WHEN 'FRONT_ROW' THEN 2
         WHEN 'GA' THEN 3
       END`,
  );

  return result.rows;
};

export const getTicketByTier = async (
  tier: string,
): Promise<TicketInventory | null> => {
  const result = await pool.query<TicketInventory>(
    `SELECT
       id,
       tier,
       price,
       total_quantity,
       available_quantity
     FROM ticket_inventory
     WHERE tier = $1`,
    [tier],
  );

  return result.rows[0] ?? null;
};
