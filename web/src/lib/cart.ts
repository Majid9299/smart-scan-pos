import type { SaleSource } from "./db";

export interface CartItem {
  key: string;
  barcode: string | null;
  name: string;
  price: number;
  quantity: number;
  source: SaleSource;
  confidence: number | null;
}

export function cartTotal(cart: CartItem[]) {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
