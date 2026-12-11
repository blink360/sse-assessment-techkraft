
"use client";

import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../../global-state/CartState";

type Props = {
    open: boolean;
    onClose: () => void;
    onCheckout: () => void;
};

const CartModal = ({ open, onClose, onCheckout }: Props) => {
    const items = useCart((state) => state.items);
    const updateQuantity = useCart(
        (state) => state.updateQuantity
    );
    const removeFromCart = useCart(
        (state) => state.removeFromCart
    );

    if (!open) return null;

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold">Your cart</h2>
                        <p className="mt-1 text-sm text-zinc-400">
                            Review your ticket selection.
                        </p>
                    </div>

                    <button onClick={onClose} aria-label="Close cart">
                        <X size={20} />
                    </button>
                </div>

                {items.length === 0 ? (
                    <p className="py-10 text-center text-sm text-zinc-400">
                        Your cart is empty.
                    </p>
                ) : (
                    <>
                        <div className="max-h-72 space-y-4 overflow-y-auto">
                            {items.map((item) => (
                                <div
                                    key={item.tier}
                                    className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4"
                                >
                                    <div>
                                        <h3 className="font-medium">{item.name}</h3>
                                        <p className="mt-1 text-sm text-zinc-400">
                                            ${item.price} × {item.quantity}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() =>
                                                updateQuantity(item.tier, item.quantity - 1)
                                            }
                                            aria-label={`Decrease ${item.name}`}
                                            className="rounded border border-zinc-700 p-1.5 hover:bg-zinc-800"
                                        >
                                            <Minus size={14} />
                                        </button>

                                        <span className="w-5 text-center text-sm">
                                            {item.quantity}
                                        </span>

                                        <button
                                            onClick={() =>
                                                updateQuantity(item.tier, item.quantity + 1)
                                            }
                                            aria-label={`Increase ${item.name}`}
                                            className="rounded border border-zinc-700 p-1.5 hover:bg-zinc-800"
                                        >
                                            <Plus size={14} />
                                        </button>

                                        <button
                                            onClick={() => removeFromCart(item.tier)}
                                            aria-label={`Remove ${item.name}`}
                                            className="ml-2 text-red-400 hover:text-red-300"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 flex items-center justify-between">
                            <span className="text-sm text-zinc-400">Total</span>
                            <span className="text-2xl font-bold">
                                ${total.toFixed(2)}
                            </span>
                        </div>

                        <button
                            onClick={onCheckout}
                            className="mt-6 w-full rounded-lg bg-violet-600 px-4 py-3 font-semibold hover:bg-violet-500"
                        >
                            Continue to checkout
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default CartModal;
