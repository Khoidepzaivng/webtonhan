import type { AccountCartItem, CartItem, ServiceCartItem } from "./types";

/** Add service quantities together; an account can occur only once and always has qty=1. */
export function addService(items: CartItem[], serviceId: string, qty = 1): CartItem[] {
  if (!serviceId.trim() || !Number.isInteger(qty) || qty < 1) return items;
  const existing = items.find((item): item is ServiceCartItem =>
    item.kind === "service" && item.serviceId === serviceId,
  );
  if (!existing) return [...items, { kind: "service", serviceId, qty }];
  return items.map((item) =>
    item.kind === "service" && item.serviceId === serviceId
      ? { ...item, qty: item.qty + qty }
      : item,
  );
}

export function addAccount(items: CartItem[], accountId: string): CartItem[] {
  if (!accountId.trim() || items.some((item) => item.kind === "account" && item.accountId === accountId)) {
    return items;
  }
  const accountItem: AccountCartItem = { kind: "account", accountId, qty: 1 };
  return [...items, accountItem];
}

export function setServiceQuantity(items: CartItem[], serviceId: string, qty: number): CartItem[] {
  if (!Number.isInteger(qty)) return items;
  if (qty <= 0) {
    return items.filter((item) => item.kind !== "service" || item.serviceId !== serviceId);
  }
  return items.map((item) =>
    item.kind === "service" && item.serviceId === serviceId
      ? { ...item, qty }
      : item,
  );
}

export function removeAccount(items: CartItem[], accountId: string): CartItem[] {
  return items.filter((item) => item.kind !== "account" || item.accountId !== accountId);
}
