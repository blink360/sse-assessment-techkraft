
"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, CheckCircle, AlertCircle } from "lucide-react";

import { useCart } from "../../global-state/CartState";
import { createBooking } from "../../services/booking.service";
import type { BookingRequest } from "../../lib/types/ticket-booking.types";

interface ICheckoutModalProps {
    open: boolean;
    onClose: () => void;
};

const CheckoutModal = ({ open, onClose }: ICheckoutModalProps) => {
    const queryClient = useQueryClient();

    const items = useCart((state) => state.items);
    const userId = useCart((state) => state.userId);
    const idempotencyKey = useCart((state) => state.idempotencyKey);
    const clearCart = useCart((state) => state.clearCart);

    const [paymentResult, setPaymentResult] = useState<
        "SUCCESS" | "FAILURE"
    >("SUCCESS");

    const [booking, setBooking] = useState<Awaited<
        ReturnType<typeof createBooking>
    > | null>(null);

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const bookingMutation = useMutation({
        mutationFn: createBooking,

        onSuccess: (result) => {
            setBooking(result);
            clearCart();

            queryClient.invalidateQueries({
                queryKey: ["tickets"],
            });
        },
    });

    if (!open) return null;

    const handleConfirmBooking = () => {
        if (!userId || !idempotencyKey || items.length === 0) {
            return;
        }

        const request: BookingRequest = {
            userId,
            idempotencyKey,
            items: items.map((item) => ({
                tier: item.tier,
                quantity: item.quantity,
            })),
            paymentResult,
        };

        bookingMutation.mutate(request);
    };

    const handleClose = () => {
        if (bookingMutation.isPending) return;
        setBooking(null);
        bookingMutation.reset();
        setPaymentResult("SUCCESS");
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">

                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold">
                            {booking ? "Booking confirmed" : "Checkout"}
                        </h2>

                        <p className="mt-1 text-sm text-zinc-400">
                            {booking
                                ? "Your tickets have been booked successfully."
                                : "Review your order before confirming."}
                        </p>
                    </div>

                    <button
                        onClick={handleClose}
                        disabled={bookingMutation.isPending}
                        aria-label="Close checkout"
                        className="text-zinc-400 hover:text-white disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                {booking ? (
                    <div className="py-6 text-center">
                        <CheckCircle
                            size={52}
                            className="mx-auto mb-4 text-green-500"
                        />

                        <h3 className="text-xl font-semibold">
                            Booking successful!
                        </h3>

                        <p className="mt-2 text-sm text-zinc-400">
                            Booking ID: {booking.id}
                        </p>

                        <p className="mt-4 text-2xl font-bold">
                            ${booking.totalAmount.toFixed(2)}
                        </p>

                        <button
                            onClick={handleClose}
                            className="mt-6 w-full rounded-lg bg-violet-600 px-4 py-3 font-semibold hover:bg-violet-500"
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Order summary */}
                        <div className="space-y-4">
                            <h3 className="font-semibold">
                                Order summary
                            </h3>

                            {items.map((item) => (
                                <div
                                    key={item.tier}
                                    className="flex justify-between border-b border-zinc-800 pb-3"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {item.name}
                                        </p>

                                        <p className="text-sm text-zinc-400">
                                            ${item.price.toFixed(2)} × {item.quantity}
                                        </p>
                                    </div>

                                    <p className="font-medium">
                                        ${(item.price * item.quantity).toFixed(2)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Total */}
                        <div className="mt-6 flex justify-between">
                            <span className="text-zinc-400">
                                Total
                            </span>

                            <span className="text-2xl font-bold">
                                ${total.toFixed(2)}
                            </span>
                        </div>

                        {bookingMutation.isError && (
                            <div className="mt-4 flex gap-2 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-400">
                                <AlertCircle size={18} className="shrink-0" />

                                <p>
                                    {bookingMutation.error.message ||
                                        "Unable to complete your booking. Please try again."}
                                </p>
                            </div>
                        )}

                        <button
                            onClick={handleConfirmBooking}
                            disabled={
                                bookingMutation.isPending ||
                                items.length === 0 ||
                                !userId ||
                                !idempotencyKey
                            }
                            className="mt-6 w-full rounded-lg bg-violet-600 px-4 py-3 font-semibold hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {bookingMutation.isPending
                                ? "Processing booking..."
                                : `Confirm booking · $${total.toFixed(2)}`}
                        </button>

                        <button
                            onClick={handleClose}
                            disabled={bookingMutation.isPending}
                            className="mt-3 w-full py-2 text-sm text-zinc-400 hover:text-white"
                        >
                            Back to cart
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default CheckoutModal;
