
"use client";
import { ShoppingCart } from "lucide-react";
import { useCart } from "../../global-state/CartState";

interface ICartButtonProps {
    onClick: () => void;
};

const CartButton = ({ onClick }: ICartButtonProps) => {
    const items = useCart((state) => state.items);

    const count = items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    return (
        <button
            onClick={onClick}
            className="flex items-center gap-3 rounded-lg border border-zinc-700 px-4 py-2 hover:bg-zinc-800"
        >
            <ShoppingCart size={18} />

            <span className="text-sm font-medium">Cart ({count})</span>

            <span className="text-sm font-semibold">
                ${total.toFixed(2)}
            </span>
        </button>
    );
};

export default CartButton;
