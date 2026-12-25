import { redirect } from "next/navigation";

/** Old address of the order list, which lives in the customer's account. */
export default function OrdersPage() {
  redirect("/profile/orders");
}
