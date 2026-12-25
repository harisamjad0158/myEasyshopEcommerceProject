"use client";

import { removeFromCart } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

/** After a confirmed PayPal payment, empty the browser cart (once). */
const PaidCartReset = () => {
  const paidWithPayPal = useSearchParams().get("payment") === "paypal";
  const { cartItems } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!paidWithPayPal) return;
    cartItems.forEach((item) => dispatch(removeFromCart(item._id)));
  }, [paidWithPayPal, cartItems, dispatch]);

  return null;
};

export default PaidCartReset;
