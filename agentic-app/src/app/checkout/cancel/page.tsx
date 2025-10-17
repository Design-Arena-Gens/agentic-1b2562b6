"use client";

import Link from "next/link";

export default function CheckoutCanceledPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 text-center shadow-2xl shadow-rose-500/10">
        <p className="text-sm uppercase tracking-[0.3em] text-rose-300">
          Checkout canceled
        </p>
        <h1 className="mt-3 text-3xl font-semibold">No worries.</h1>
        <p className="mt-4 text-sm text-slate-300">
          You can make changes to your cart or try checking out again whenever
          you&apos;re ready.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
        >
          Back to cart
        </Link>
      </div>
    </main>
  );
}
