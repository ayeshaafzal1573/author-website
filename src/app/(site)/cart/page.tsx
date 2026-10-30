import type { Metadata } from "next";
import { CartView } from "@/components/site/cart-views";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <div className="container-site pb-24 pt-14 md:pt-20">
      <p className="eyebrow mb-4">Bookshop</p>
      <h1 className="display-lg mb-12">Your cart</h1>
      <CartView shippingFee={settings.shippingFee} currency={settings.currency} />
    </div>
  );
}
