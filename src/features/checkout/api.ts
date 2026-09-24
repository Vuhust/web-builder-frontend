import type { Address, Order } from "@/types";

/** COD orders stay on Next.js local API (not Spring). */
export async function createCodOrder(
  address: Omit<Address, "id">
): Promise<Order> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(address),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Create order failed");
  return json.data as Order;
}
