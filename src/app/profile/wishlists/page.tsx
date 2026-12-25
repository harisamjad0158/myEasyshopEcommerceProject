import React from "react";
import Wishlists from "./Wishlists";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wishlist | EasyShop",
  description:
    "Manage your EasyShop account.",
};

const WishlistPage = () => {
  return <Wishlists />;
};

export default WishlistPage;
