
"use client";

import { useState } from "react";
import TicketList from "../components/ticket-listing/TicketList";
import CartButton from "../components/cart/CartButton";
import CartModal from "../components/cart/CartModal";
import HeroBanner from "../components/ticket-listing/HeroBanner";
import CheckoutModal from "../components/cart/CheckoutModal";

const Home = () => {
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  return (
    <main className="min-h-screen">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <span className="text-xl font-bold">
            Tixly<span className="text-violet-500">.</span>
          </span>

          <CartButton onClick={() => setCartOpen(true)} />
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-12">
        <HeroBanner />
        <TicketList />
      </div>

      <CartModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false)
          setCheckoutOpen(true)
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
      />
    </main>
  );
};

export default Home;
