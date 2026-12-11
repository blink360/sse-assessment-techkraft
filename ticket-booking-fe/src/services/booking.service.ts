import type {
  BookingRequest,
  TicketTier,
} from "../lib/types/ticket-booking.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type BookingResponse = {
  id: string;
  userId: string;
  totalAmount: number;
  status: "CONFIRMED";
  items: {
    tier: TicketTier;
    quantity: number;
    unitPrice: number;
  }[];
  createdAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export const createBooking = async (
  request: BookingRequest,
): Promise<BookingResponse> => {
  const response = await fetch(`${API_URL}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Booking failed");
  }

  return result.data;
};
