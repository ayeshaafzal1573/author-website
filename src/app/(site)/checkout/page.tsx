import type { Metadata } from "next";
import { CheckoutForm } from "@/components/site/cart-views";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const settings = await getSettings();
  return (
    <div className="container-site pb-24 pt-14 md:pt-20">
      <p className="eyebrow mb-4">Checkout</p>
      <h1 className="display-lg mb-12">Almost there</h1>
      <CheckoutForm shippingFee={settings.shippingFee} currency={settings.currency} />
    </div>
  );
}
