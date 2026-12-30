/** Service catalog remains backed by the existing shared 28-item catalog. */
export type ServiceCategoryId = "kiem" | "tien" | "sea" | "cap";

export type ServiceCatalogEntry = {
  id: string;
  name: string;
  category: ServiceCategoryId;
  price: number;
  description: string;
};
