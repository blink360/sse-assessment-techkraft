
"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import AddToCartButton from "../cart/AddToCartButton";
import type { Ticket } from "../../lib/types/ticket-booking.types";

interface ITicketCardProps {
    ticket: Ticket;
};

const TicketCard = ({ ticket }: ITicketCardProps) => {
    const [quantity, setQuantity] = useState(0);

    return (
        <div className="rounded-xl border border-zinc-700 border-t-2 border-t-violet-500 bg-zinc-900 p-6 shadow-lg transition hover:border-violet-500/60 hover:bg-zinc-800">
            <h3 className="font-semibold">{ticket.name}</h3>

            <p className="mt-3 min-h-10 text-sm text-zinc-400">
                {ticket.description}
            </p>

            <div className="mt-6">
                <span className="text-3xl font-bold">${ticket.price}</span>
                <span className="ml-2 text-sm text-zinc-500">/ ticket</span>
            </div>

            <p className="mt-2 text-xs text-zinc-500">
                {ticket.availableQuantity} tickets available
            </p>

            <div className="my-6 flex items-center justify-between border-t border-zinc-800 pt-5">
                <span className="text-sm text-zinc-400">Quantity</span>

                <div className="flex items-center gap-4">
                    <button
                        onClick={() =>
                            setQuantity((current) => Math.max(0, current - 1))
                        }
                        disabled={quantity === 0}
                        className="rounded-lg border border-zinc-700 p-2 hover:bg-zinc-800 disabled:opacity-30"
                        aria-label={`Decrease ${ticket.name} quantity`}
                    >
                        <Minus size={16} />
                    </button>

                    <span className="w-5 text-center font-semibold">
                        {quantity}
                    </span>

                    <button
                        onClick={() =>
                            setQuantity((current) =>
                                Math.min(ticket.availableQuantity, current + 1)
                            )
                        }
                        disabled={quantity >= ticket.availableQuantity}
                        className="rounded-lg border border-zinc-700 p-2 hover:bg-zinc-800 disabled:opacity-30"
                        aria-label={`Increase ${ticket.name} quantity`}
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

            <AddToCartButton ticket={ticket} quantity={quantity} />
        </div>
    );
};

export default TicketCard;
