export type Money = { amount: string; currencyCode: string };
export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
  image: { url: string } | null;
};
export type Connection<T> = {
  nodes: T[];
  pageInfo: { hasNextPage: boolean; endCursor: string };
};
export type Product = {
  handle: string;
  title: string;
  description: string;
  images: { nodes: { url: string }[] };
  variants: Connection<Variant>;
};
export type Line = {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: Omit<Variant, "price"> & {
    product: { title: string; handle: string };
  };
};
export type Cart = {
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: { nodes: Line[]; pageInfo: { hasNextPage: boolean } };
};
