
"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "../../global-state/CartState";
import type { Ticket } from "../../lib/types/ticket-booking.types";

interface IAddToCartButtonProps {
    ticket: Ticket;
    quantity: number;
};

const AddToCartButton = ({ ticket, quantity }: IAddToCartButtonProps) => {
    const addToCart = useCart((state) => state.addToCart);
    const [added, setAdded] = useState(false);

    const handleAddToCart = () => {
        if (quantity <= 0) return;

        addToCart(ticket, quantity);

        setAdded(true);

        toast.success(`${ticket.name} added to cart`, {
            description: `${quantity} ticket${quantity > 1 ? "s" : ""} added.`,
        });

        setTimeout(() => setAdded(false), 1500);
    };

    return (
        <button
            onClick={handleAddToCart}
            disabled={quantity <= 0 || ticket.availableQuantity <= 0}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition ${added
                    ? "bg-green-600 text-white"
                    : "bg-violet-600 text-white hover:bg-violet-500"
                } disabled:cursor-not-allowed disabled:opacity-50`}
        >
            {added ? (
                <>
                    <Check size={18} />
                    Added to Cart
                </>
            ) : (
                <>
                    <ShoppingCart size={18} />
                    Add to Cart
                </>
            )}
        </button>
    );
};

export default AddToCartButton;
