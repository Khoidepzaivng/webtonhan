/** Shared cart contract. Product-specific quantity rules are enforced by cartRules. */
export type ServiceCartItem = {
  kind: "service";
  serviceId: string;
  qty: number;
};

export type AccountCartItem = {
  kind: "account";
  accountId: string;
  qty: 1;
};

export type CartItem = ServiceCartItem | AccountCartItem;

export type CartSnapshot = {
  items: CartItem[];
  updatedAt: string;
};
