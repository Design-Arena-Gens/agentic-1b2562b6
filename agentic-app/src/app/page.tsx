'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageDataUrl?: string;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

export default function Home() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [currentPhoto, setCurrentPhoto] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initCamera = async () => {
      if (!("mediaDevices" in navigator) || !navigator.mediaDevices?.getUserMedia) {
        setCaptureError("Camera access is not supported on this device.");
        return;
      }

      try {
        setCaptureError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
          await videoRef.current.play();
          setIsCameraReady(true);
        }
      } catch (error) {
        if (error instanceof Error) {
          setCaptureError(error.message);
        } else {
          setCaptureError("Unable to access camera.");
        }
      }
    };

    initCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [stopStream]);

  const handleCapture = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");

    if (!context) {
      setCaptureError("Unable to capture image.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCurrentPhoto(dataUrl);
    void video.pause();
  }, []);

  const handleRetake = useCallback(() => {
    setCurrentPhoto(null);
    setCaptureError(null);
    if (videoRef.current) {
      void videoRef.current.play();
    }
  }, []);

  const handleAddToCart = useCallback(() => {
    setCheckoutError(null);
    if (!currentPhoto) {
      setCaptureError("Capture an item photo before adding to cart.");
      return;
    }

    if (!itemName.trim()) {
      setCaptureError("Add a short item name to continue.");
      return;
    }

    const numericPrice = Number.parseFloat(itemPrice);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setCaptureError("Enter a valid price greater than zero.");
      return;
    }

    const newItem: CartItem = {
      id: crypto.randomUUID(),
      name: itemName.trim(),
      price: Number.parseFloat(numericPrice.toFixed(2)),
      quantity: 1,
      imageDataUrl: currentPhoto,
    };

    setCart((prev) => [newItem, ...prev]);
    setItemName("");
    setItemPrice("");
    setCurrentPhoto(null);
    if (videoRef.current) {
      void videoRef.current.play();
    }
  }, [currentPhoto, itemName, itemPrice]);

  const handleQuantityChange = useCallback((id: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleCheckout = useCallback(async () => {
    setCheckoutError(null);
    if (!cart.length) {
      setCheckoutError("Add at least one item before checking out.");
      return;
    }

    setIsCheckoutLoading(true);
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Unable to create checkout session.");
      }

      const { url } = (await response.json()) as { url?: string };

      if (url) {
        window.location.href = url;
      } else {
        throw new Error("Missing checkout session details.");
      }
    } catch (error) {
      if (error instanceof Error) {
        setCheckoutError(error.message);
      } else {
        setCheckoutError("Unexpected error during checkout.");
      }
    } finally {
      setIsCheckoutLoading(false);
    }
  }, [cart]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pb-16 pt-8 sm:px-8">
        <header className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-400">
            Snap &amp; Shop
          </p>
          <h1 className="text-3xl font-semibold sm:text-4xl">
            Capture products, build your cart, and check out in moments.
          </h1>
          <p className="text-sm text-slate-300 sm:text-base">
            Use your camera to photograph the item you want. Add details, drop
            it into your cart, and finish with a secure Stripe checkout.
          </p>
        </header>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-950 p-6 shadow-2xl shadow-cyan-500/10">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
              {currentPhoto ? (
                <Image
                  src={currentPhoto}
                  alt="Captured item"
                  width={1280}
                  height={720}
                  className="h-full w-full object-contain"
                />
              ) : (
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  className="h-full w-full object-cover"
                />
              )}
              <canvas
                ref={canvasRef}
                className="hidden"
                aria-hidden="true"
              />
            </div>

            {!currentPhoto && (
              <button
                type="button"
                onClick={handleCapture}
                disabled={!isCameraReady}
                className="flex items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
              >
                {isCameraReady ? "Capture Item" : "Preparing camera..."}
              </button>
            )}

            {currentPhoto && (
              <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-white/5 p-5 backdrop-blur">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm text-slate-300">
                    Item name
                    <input
                      value={itemName}
                      onChange={(event) => setItemName(event.target.value)}
                      placeholder="Custom sneakers"
                      className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm text-slate-300">
                    Price (USD)
                    <input
                      value={itemPrice}
                      onChange={(event) => setItemPrice(event.target.value)}
                      placeholder="79.99"
                      inputMode="decimal"
                      className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="flex w-full items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                  >
                    Add to cart
                  </button>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="flex w-full items-center justify-center rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/40"
                  >
                    Retake
                  </button>
                </div>
              </div>
            )}
            {captureError && (
              <p className="text-sm text-rose-300">{captureError}</p>
            )}
          </div>

          <aside className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-xl shadow-cyan-500/5 backdrop-blur">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Your cart</h2>
              <span className="text-sm uppercase tracking-[0.2em] text-slate-400">
                {cart.length} item{cart.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-2xl border border-white/10 bg-slate-950/80 p-4"
                >
                  {item.imageDataUrl ? (
                    <Image
                      src={item.imageDataUrl}
                      alt={item.name}
                      width={96}
                      height={96}
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-slate-800 text-xs text-slate-400">
                      No image
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-base font-medium text-white">
                        {item.name}
                      </p>
                      <p className="text-sm text-slate-400">
                        {formatCurrency(item.price)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item.id, item.quantity - 1)
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-lg text-white transition hover:border-white/40"
                        >
                          &minus;
                        </button>
                        <span className="w-6 text-center text-sm text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item.id, item.quantity + 1)
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-lg text-white transition hover:border-white/40"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-xs uppercase tracking-[0.2em] text-rose-300 hover:text-rose-200"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {!cart.length && (
                <p className="rounded-2xl border border-dashed border-white/20 bg-slate-900/60 p-6 text-sm text-slate-400">
                  Capture an item to see it appear in your cart.
                </p>
              )}
            </div>

            <div className="mt-auto flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-5">
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>Subtotal</span>
                <span>{formatCurrency(total)}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="flex items-center justify-between text-lg font-semibold text-white">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={isCheckoutLoading || !cart.length}
                className="mt-2 flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:bg-white/30 disabled:text-slate-500"
              >
                {isCheckoutLoading ? "Redirecting…" : "Checkout with Stripe"}
              </button>
              {checkoutError && (
                <p className="text-xs text-rose-300">{checkoutError}</p>
              )}
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}
