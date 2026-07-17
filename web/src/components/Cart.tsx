"use client";

import { cartTotal, type CartItem } from "@/lib/cart";

export default function Cart({
  cart,
  onChangeQuantity,
  onRemove,
  onCheckout,
}: {
  cart: CartItem[];
  onChangeQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
}) {
  const total = cartTotal(cart);

  return (
    <div className="cart">
      <h2>السلة</h2>
      {cart.length === 0 ? (
        <p className="empty">لا توجد منتجات — امسح منتجاً وأضفه للسلة</p>
      ) : (
        <>
          <ul className="cartItems">
            {cart.map((item) => (
              <li key={item.key}>
                <span className="name">{item.name}</span>
                <span className="qty">
                  <button onClick={() => onChangeQuantity(item.key, item.quantity - 1)}>-</button>
                  {item.quantity}
                  <button onClick={() => onChangeQuantity(item.key, item.quantity + 1)}>+</button>
                </span>
                <span className="lineTotal">{(item.price * item.quantity).toFixed(2)} ر.ع</span>
                <button className="remove" onClick={() => onRemove(item.key)}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <div className="total">
            <strong>الإجمالي:</strong> {total.toFixed(2)} ر.ع
          </div>
          <button className="checkout" onClick={onCheckout}>
            إنهاء البيع
          </button>
        </>
      )}
    </div>
  );
}
