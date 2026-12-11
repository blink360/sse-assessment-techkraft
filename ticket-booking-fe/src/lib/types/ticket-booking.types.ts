export type TicketTier = "VIP" | "FRONT_ROW" | "GA";

export type Ticket = {
  id: string;
  tier: TicketTier;
  name: string;
  description: string;
  price: number;
  availableQuantity: number;
};

export type CartItem = {
  tier: TicketTier;
  name: string;
  price: number;
  quantity: number;
};

export type BookingRequest = {
  userId: string;
  idempotencyKey: string;
  items: {
    tier: TicketTier;
    quantity: number;
  }[];
  paymentResult: "SUCCESS" | "FAILURE";
};
