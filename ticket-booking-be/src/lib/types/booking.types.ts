export type TicketTier = "VIP" | "FRONT_ROW" | "GA";

export interface TicketInventory {
  id: string;
  tier: TicketTier;
  price: string;
  total_quantity: number;
  available_quantity: number;
}

export interface BookingRequest {
  userId: string;
  idempotencyKey: string;
  items: {
    tier: TicketTier;
    quantity: number;
  }[];
  paymentResult?: "SUCCESS" | "FAILURE";
}

export interface BookingItem {
  tier: TicketTier;
  quantity: number;
  unitPrice: number;
}

export interface BookingResponse {
  id: string;
  userId: string;
  totalAmount: number;
  status: "CONFIRMED";
  items: BookingItem[];
  createdAt: Date;
}
