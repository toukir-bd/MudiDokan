export type Product = {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
};

export type CartLine = { productId: string; quantity: number };

export type SaleLine = {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
};

export type Sale = {
  id: string;
  number: string;
  createdAt: string;
  lines: SaleLine[];
  total: number;
  profit: number;
};

export type StorePage = "dashboard" | "analytics" | "products" | "sell" | "sales";

export type ProductDraft = {
  name: string;
  sku: string;
  barcode: string;
  buyPrice: string;
  sellPrice: string;
  stock: string;
};

export const emptyProductDraft: ProductDraft = {
  name: "",
  sku: "",
  barcode: "",
  buyPrice: "",
  sellPrice: "",
  stock: "",
};

export const formatMoney = (value: number) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(value);
