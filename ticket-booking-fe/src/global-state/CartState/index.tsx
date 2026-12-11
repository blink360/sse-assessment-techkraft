
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Ticket } from "../../lib/types/ticket-booking.types";

type CartState = {
    userId: string | null;
    idempotencyKey: string | null;
    items: CartItem[];
    addToCart: (ticket: Ticket, quantity: number) => void;
    updateQuantity: (tier: CartItem["tier"], quantity: number) => void;
    removeFromCart: (tier: CartItem["tier"]) => void;
    clearCart: () => void;
};

const generateId = () => crypto.randomUUID();

export const useCart = create<CartState>()(
    persist(
        (set) => ({
            userId: null,
            idempotencyKey: null,
            items: [],

            addToCart: (ticket, quantity) =>
                set((state) => {
                    if (quantity <= 0) return state;

                    const existingItem = state.items.find(
                        (item) => item.tier === ticket.tier
                    );

                    const currentQuantity = existingItem?.quantity ?? 0;
                    const newQuantity = Math.min(
                        currentQuantity + quantity,
                        ticket.availableQuantity
                    );

                    const updatedItem: CartItem = {
                        tier: ticket.tier,
                        name: ticket.name,
                        price: ticket.price,
                        quantity: newQuantity,
                    };

                    const items = existingItem
                        ? state.items.map((item) =>
                            item.tier === ticket.tier ? updatedItem : item
                        )
                        : [...state.items, updatedItem];

                    return {
                        userId: state.userId ?? generateId(),
                        idempotencyKey: generateId(),
                        items,
                    };
                }),

            updateQuantity: (tier, quantity) =>
                set((state) => {
                    const items = state.items
                        .map((item) =>
                            item.tier === tier ? { ...item, quantity } : item
                        )
                        .filter((item) => item.quantity > 0);

                    if (items.length === 0) {
                        return {
                            items: [],
                            userId: null,
                            idempotencyKey: null,
                        };
                    }

                    return {
                        items,
                        idempotencyKey: generateId(),
                    };
                }),

            removeFromCart: (tier) =>
                set((state) => {
                    const items = state.items.filter((item) => item.tier !== tier);

                    if (items.length === 0) {
                        return {
                            items: [],
                            userId: null,
                            idempotencyKey: null,
                        };
                    }

                    return {
                        items,
                        idempotencyKey: generateId(),
                    };
                }),

            clearCart: () =>
                set({
                    userId: null,
                    idempotencyKey: null,
                    items: [],
                }),
        }),
        {
            name: "ticket-booking-cart",
        }
    )
);
