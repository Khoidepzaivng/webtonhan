/** Public catalog data. Never put credentials or handover secrets in this shape. */
export type GameAccountStatus = "available" | "reserved" | "sold" | "hidden";

export type GameAccountCatalogItem = {
  id: string;
  code: string;
  gameId: string;
  title: string;
  description?: string;
  price: number;
  images: string[];
  specifications: Record<string, string | number | boolean>;
  status: GameAccountStatus;
  quantity: 1;
  createdAt: string;
  updatedAt: string;
};

/** Private handover data; must be fetched only by an authorized server after payment. */
export type GameAccountHandover = {
  accountId: string;
  credentials: {
    username: string;
    password: string;
    recoveryDetails?: string;
  };
  instructions?: string;
  releasedAt?: string;
};
