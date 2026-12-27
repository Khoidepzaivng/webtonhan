export type ShopCategory = "kiem" | "tien" | "sea" | "cap";

export type ShopService = {
  id: string;
  name: string;
  price: number;
  cat: ShopCategory;
  desc: string;
  tag?: string;
};

/**
 * Single source of truth for storefront display, order price validation,
 * and AI recommendations. Never trust prices supplied by the browser.
 */
export const SHOP_SERVICES: ShopService[] = [
  { id: "full-vo", name: "Lấy Full Vỏ", price: 150000, cat: "kiem", desc: "Trọn bộ vỏ kiếm, làm tận tay", tag: "HOT" },
  { id: "good", name: "Lấy Good", price: 20000, cat: "kiem", desc: "Lấy nhanh, báo khi xong" },
  { id: "huyet-quy", name: "Lấy Huyết Quỷ Thuật (ko tính tim)", price: 10000, cat: "kiem", desc: "Chưa gồm tim, nhắn shop nếu cần thêm" },
  { id: "combat-v2", name: "Combat V2", price: 30000, cat: "kiem", desc: "Nâng Combat lên V2" },
  { id: "cdk", name: "Song Kiếm (CDK) Full", price: 30000, cat: "kiem", desc: "Full Song Kiếm CDK", tag: "BEST" },
  { id: "tam-bao", name: "Tam Bảo Kiếm Full", price: 40000, cat: "kiem", desc: "Full Tam Bảo Kiếm" },
  { id: "yama", name: "Yama / Tusita", price: 10000, cat: "kiem", desc: "Lấy Yama hoặc Tusita" },
  { id: "luoi-hai", name: "Lưỡi Hái / Gitar", price: 15000, cat: "kiem", desc: "Lấy Lưỡi Hái hoặc Gitar" },
  { id: "mo-neo", name: "Mỏ Neo / Dragon Stom / Dragon Huts", price: 30000, cat: "kiem", desc: "Chọn 1 món, ghi chú khi đặt" },
  { id: "beli-10", name: "Beli 10M", price: 5000, cat: "tien", desc: "Cày 10M Beli vào acc" },
  { id: "beli-20", name: "Beli 20M", price: 10000, cat: "tien", desc: "Cày 20M Beli vào acc" },
  { id: "beli-30", name: "Beli 30M", price: 15000, cat: "tien", desc: "Cày 30M Beli vào acc", tag: "HOT" },
  { id: "beli-40", name: "Beli 40M", price: 20000, cat: "tien", desc: "Cày 40M Beli vào acc" },
  { id: "raid-thuong", name: "Raid Thường", price: 10000, cat: "sea", desc: "Kéo raid thường, thức tỉnh trái" },
  { id: "raid-mochi", name: "Raid Mochi", price: 20000, cat: "sea", desc: "Kéo raid Mochi Dough" },
  { id: "loi-v2", name: "Lôi V2", price: 40000, cat: "sea", desc: "Lấy Lôi V2 qua Sea Event" },
  { id: "control-v2", name: "Control V2", price: 150000, cat: "sea", desc: "Lấy Control V2", tag: "BEST" },
  { id: "keo-tym", name: "Kéo Tym về Tiki / Hidra", price: 20000, cat: "sea", desc: "Kéo tim về Tiki hoặc Hydra" },
  { id: "gat-can", name: "Gạt Cần", price: 25000, cat: "cap", desc: "Gạt cần mở tộc V4" },
  { id: "gear-123", name: "Gear 1 / 2 / 3 (mỗi Gear)", price: 15000, cat: "cap", desc: "Giá cho mỗi Gear, ghi chú Gear cần" },
  { id: "full-gear", name: "Full Gear", price: 100000, cat: "cap", desc: "Full Gear tộc V4", tag: "HOT" },
  { id: "toc-ca", name: "Tộc Cá (Full)", price: 50000, cat: "cap", desc: "Tộc Cá full Gear" },
  { id: "nguoi-may", name: "Người Máy (Full)", price: 200000, cat: "cap", desc: "Tộc Người Máy full Gear" },
  { id: "lv1-max", name: "Cày Lv 1 - Max", price: 90000, cat: "cap", desc: "Từ Lv 1 lên Max" },
  { id: "lv700-max", name: "Cày Lv 700 - Max", price: 50000, cat: "cap", desc: "Từ Lv 700 lên Max" },
  { id: "lv1500-max", name: "Cày Lv 1500 - Max", price: 30000, cat: "cap", desc: "Từ Lv 1500 lên Max" },
  { id: "lv1800-3000", name: "Cày Lv 1800 - 3000", price: 75000, cat: "cap", desc: "Cày từ Lv 1800 đến 3000" },
  { id: "combo", name: "COMBO: Lv Max + Sougutar + CDK + Gạt Cần + 1 Tộc V4", price: 250000, cat: "cap", desc: "Combo trọn gói tiết kiệm nhất", tag: "COMBO" },
];
