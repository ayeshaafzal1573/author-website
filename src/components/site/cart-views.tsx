"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { placeOrder, refreshCart } from "@/actions/public";
import { useCart, type CartItem } from "@/components/site/cart";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/empty-state";
import { TextArea, TextField } from "@/components/ui/field";
import { BookCover } from "@/components/ui/media";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";

/** Re-checks prices and stock against the server once per visit. */
function useSyncedCart() {
  const cart = useCart();
  const { toast } = useToast();
  const [synced, setSynced] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!cart.ready || started.current) return;
    started.current = true;
    const ids = cart.items.map((i) => i.id);
    refreshCart(ids)
      .then((fresh) => {
        let changed = false;
        const next: CartItem[] = [];
        for (const item of cart.items) {
          const f = fresh.find((b) => b.id === item.id);
          if (!f || f.stock <= 0) {
            changed = true;
            continue;
          }
          const quantity = Math.min(item.quantity, f.stock);
          if (quantity !== item.quantity || f.price !== item.price) changed = true;
          next.push({ ...item, ...f, quantity });
        }
        if (changed) {
          cart.replace(next);
          toast("Your cart was updated with current prices and availability.", "info");
        }
      })
      .catch(() => undefined)
      .finally(() => setSynced(true));
  }, [cart, toast]);

  return { ...cart, synced };
}

function QuantityStepper({ item }: { item: CartItem }) {
  const { setQuantity } = useCart();
  const max = Math.min(20, item.stock || 20);
  return (
    <div className="flex h-10 items-center border border-line bg-paper" style={{ borderRadius: "var(--radius)" }}>
      <button type="button" onClick={() => setQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} className="h-full w-9 text-muted hover:text-ink disabled:opacity-30" aria-label={`Decrease quantity of ${item.title}`}>
        −
      </button>
      <span className="w-8 text-center text-sm" aria-live="polite">
        {item.quantity}
      </span>
      <button type="button" onClick={() => setQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= max} className="h-full w-9 text-muted hover:text-ink disabled:opacity-30" aria-label={`Increase quantity of ${item.title}`}>
        +
      </button>
    </div>
  );
}

function Summary({ subtotal, shippingFee, currency, children }: { subtotal: number; shippingFee: number; currency: string; children?: React.ReactNode }) {
  return (
    <div className="border border-line bg-paper p-7 lg:sticky lg:top-28" style={{ borderRadius: "var(--radius)" }}>
      <h2 className="display-sm">Order summary</h2>
      <dl className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatMoney(subtotal, currency)}</dd>
        </div>
        <div className="flex justify-between text-muted">
          <dt>Shipping</dt>
          <dd>{shippingFee > 0 ? formatMoney(shippingFee, currency) : "Free"}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-4 font-serif text-xl">
          <dt>Total</dt>
          <dd>{formatMoney(subtotal + shippingFee, currency)}</dd>
        </div>
      </dl>
      <div className="mt-6 bg-canvas-alt p-4 text-sm">
        <p className="font-medium">Cash on delivery</p>
        <p className="mt-1 text-muted">Pay in cash when your order arrives.</p>
      </div>
      {children}
    </div>
  );
}

export function CartView({ shippingFee, currency }: { shippingFee: number; currency: string }) {
  const { items, ready, remove, subtotal } = useSyncedCart();
  if (!ready) return <div className="h-64 animate-pulse bg-line/40" />;
  if (!items.length) return <EmptyState title="Your cart is empty" description="Browse the bookshop and add a book or two." action={{ label: "Visit the bookshop", href: "/books" }} />;

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <ul className="divide-y divide-line border-y border-line lg:col-span-8">
        {items.map((item) => (
          <li key={item.id} className="flex gap-5 py-6 sm:gap-7">
            <Link href={`/books/${item.slug}`} className="w-20 shrink-0 sm:w-24">
              <BookCover src={item.coverImageUrl} title={item.title} author={item.author} sizes="96px" />
            </Link>
            <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <Link href={`/books/${item.slug}`} className="font-serif text-xl hover:text-accent">
                  {item.title}
                </Link>
                {item.author && <p className="mt-1 text-sm text-muted">{item.author}</p>}
                <p className="mt-2 text-sm">{formatMoney(item.price, currency)}</p>
              </div>
              <div className="flex items-center gap-6">
                <QuantityStepper item={item} />
                <p className="w-20 text-right">{formatMoney(item.price * item.quantity, currency)}</p>
                <button type="button" onClick={() => remove(item.id)} className="text-xs uppercase tracking-[0.12em] text-muted hover:text-danger" aria-label={`Remove ${item.title}`}>
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="lg:col-span-4">
        <Summary subtotal={subtotal} shippingFee={shippingFee} currency={currency}>
          <Link href="/checkout" className="btn-primary mt-6 w-full">
            Checkout
          </Link>
          <Link href="/books" className="mt-4 block text-center text-xs uppercase tracking-[0.14em] text-muted hover:text-ink">
            Continue shopping
          </Link>
        </Summary>
      </aside>
    </div>
  );
}

export function CheckoutForm({ shippingFee, currency }: { shippingFee: number; currency: string }) {
  const { items, ready, subtotal, clear } = useSyncedCart();
  if (!ready) return <div className="h-64 animate-pulse bg-line/40" />;
  if (!items.length) return <EmptyState title="Your cart is empty" description="Add a book to your cart to check out." action={{ label: "Visit the bookshop", href: "/books" }} />;

  return (
    <ActionForm action={placeOrder} refreshOnSuccess={false} onSuccess={() => clear()} className="grid gap-14 lg:grid-cols-12 lg:gap-16">
      <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ id: i.id, quantity: i.quantity })))} />
      <div className="space-y-6 lg:col-span-7">
        <h2 className="display-sm">Delivery details</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField label="Full name" name="name" required autoComplete="name" className="sm:col-span-2" />
          <TextField label="Email" name="email" type="email" required autoComplete="email" />
          <TextField label="Phone number" name="phone" type="tel" required autoComplete="tel" />
          <TextArea label="Shipping address" name="address" required rows={3} autoComplete="street-address" className="sm:col-span-2" />
          <TextField label="City" name="city" required autoComplete="address-level2" />
          <TextArea label="Order notes (optional)" name="notes" rows={2} className="sm:col-span-2" placeholder="Delivery instructions, a dedication request…" />
        </div>
      </div>
      <aside className="lg:col-span-5">
        <Summary subtotal={subtotal} shippingFee={shippingFee} currency={currency}>
          <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4">
                <span>
                  {i.title} <span className="text-muted">× {i.quantity}</span>
                </span>
                <span>{formatMoney(i.price * i.quantity, currency)}</span>
              </li>
            ))}
          </ul>
          <SubmitButton className="btn-primary mt-6 w-full" pendingLabel="Placing order…">
            Place order
          </SubmitButton>
          <Link href="/cart" className="mt-4 block text-center text-xs uppercase tracking-[0.14em] text-muted hover:text-ink">
            Edit cart
          </Link>
        </Summary>
      </aside>
    </ActionForm>
  );
}
