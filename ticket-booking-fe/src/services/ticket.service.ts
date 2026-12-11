import type { Ticket, TicketTier } from "../lib/types/ticket-booking.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type TicketInventoryResponse = {
  id: string;
  tier: TicketTier;
  price: string | number;
  total_quantity: number;
  available_quantity: number;
};

const mapTicket = (ticket: TicketInventoryResponse): Ticket => {
  const ticketDetails = {
    VIP: {
      name: "VIP",
      description: "Premium access and exclusive benefits.",
    },
    FRONT_ROW: {
      name: "Front Row",
      description: "Get closer to the live performance.",
    },
    GA: {
      name: "General Admission",
      description: "Enjoy the concert with general access.",
    },
  };

  return {
    id: ticket.id,
    tier: ticket.tier,
    name: ticketDetails[ticket.tier].name,
    description: ticketDetails[ticket.tier].description,
    price: Number(ticket.price),
    availableQuantity: ticket.available_quantity,
  };
};

export const getTickets = async (): Promise<Ticket[]> => {
  const response = await fetch(`${API_URL}/tickets`);

  if (!response.ok) {
    throw new Error("Failed to fetch tickets");
  }
  const { data } = await response.json();

  return data.map(mapTicket);
};
