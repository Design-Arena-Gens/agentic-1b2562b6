"use client";

import Link from "next/link";

export default function CheckoutSuccessPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 text-center shadow-2xl shadow-cyan-500/10">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-400">
          Payment complete
        </p>
        <h1 className="mt-3 text-3xl font-semibold">Thanks for your order!</h1>
        <p className="mt-4 text-sm text-slate-300">
          A confirmation email is on its way. Feel free to keep exploring and
          add more products to your cart.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
