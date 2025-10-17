import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe =
  stripeSecretKey != null && stripeSecretKey !== ""
    ? new Stripe(stripeSecretKey)
    : null;

type CheckoutItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

const parseItems = (items: unknown): CheckoutItem[] => {
  if (!Array.isArray(items)) {
    throw new Error("Invalid payload format.");
  }

  return items.map((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      typeof (item as CheckoutItem).name !== "string" ||
      typeof (item as CheckoutItem).price !== "number" ||
      typeof (item as CheckoutItem).quantity !== "number"
    ) {
      throw new Error("Malformed cart item.");
    }

    const normalizedQuantity = Math.max(
      1,
      Math.floor((item as CheckoutItem).quantity),
    );
    const normalizedPrice = Number.isFinite((item as CheckoutItem).price)
      ? Math.max(0, (item as CheckoutItem).price)
      : 0;

    if (normalizedPrice <= 0) {
      throw new Error("Item price must be greater than zero.");
    }

    return {
      id: String((item as CheckoutItem).id ?? crypto.randomUUID()),
      name: (item as CheckoutItem).name,
      price: Number.parseFloat(normalizedPrice.toFixed(2)),
      quantity: normalizedQuantity,
    };
  });
};

export async function POST(request: Request) {
  if (!stripe) {
    return NextResponse.json(
      { error: "Stripe secret key is not configured." },
      { status: 500 },
    );
  }

  try {
    const payload = await request.json();
    const items = parseItems(payload?.items);
    if (!items.length) {
      return NextResponse.json(
        { error: "Cart must include at least one item." },
        { status: 400 },
      );
    }

    const lineItems = items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.name,
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    const origin = request.headers.get("origin");
    const baseUrl = origin ?? new URL(request.url).origin;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${baseUrl}/checkout/success`,
      cancel_url: `${baseUrl}/checkout/cancel`,
      shipping_address_collection: { allowed_countries: ["US", "CA"] },
      metadata: {
        cart: JSON.stringify(items.map(({ id, quantity }) => ({ id, quantity }))),
      },
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create session.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
