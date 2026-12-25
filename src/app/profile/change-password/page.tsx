import React from "react";
import ChangePassword from "./ChangePass";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Change password | EasyShop",
  description:
    "Manage your EasyShop account.",
};

const ChangePassPage = () => {
  return <ChangePassword />;
};

export default ChangePassPage;
