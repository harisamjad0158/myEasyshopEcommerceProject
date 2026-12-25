import React from "react";
import Orders from "./Orders";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My orders | EasyShop",
  description:
    "Manage your EasyShop account.",
};

const OrderPage = () => {
  return <Orders />;
};

export default OrderPage;
