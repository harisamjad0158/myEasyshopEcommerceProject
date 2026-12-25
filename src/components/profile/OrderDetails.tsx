"use client";

import { useT } from "@/lib/i18n/client";
import { m } from "framer-motion";
import { useState } from "react";
import { Order } from "@/types/order";
import Image from "next/image";

const itemAnimation = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
  },
};

type OrderDetailsProps = {
  order: Order;
};

const OrderDetails = ({ order }: OrderDetailsProps) => {
  const t = useT();
  const [imageError, setImageError] = useState<Record<string, boolean>>({});

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-200 text-green-600";
      case "processing":
        return "bg-yellow-200 text-yellow-600";
      case "pending":
        return "bg-orange-200 text-orange-600";
      default:
        return "bg-gray-200 text-gray-600";
    }
  };

  return (
    <m.div variants={itemAnimation} key={order._id} className="order-details mt-10">
      <h2 className="break-all font-medium text-lg md:text-2xl">
        {t("Order #{id}", { id: order._id })}
      </h2>
      
      <div className="bg-accent my-4 rounded-lg p-4">
        <div className="flex w-full justify-between md:items-center gap-4 flex-wrap">
          <div className="flex gap-5 items-center">
            <div className={`${getStatusColor(order.status)} rounded-lg py-1 px-2 capitalize text-sm`}>
              {t(order.status)}
            </div>
          </div>
          <div className="flex gap-5 items-center">
            <strong>{t("Payment method:")}</strong>
            <div className="bg-green-200 text-green-600 rounded-lg py-1 px-2 capitalize text-sm">
              {order.paymentMethod === "paypal" ? "PayPal" : t(order.paymentMethod)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex text-sm mt-5 w-full justify-between border-b-2 flex-col gap-3 md:flex-row">
        <div className="basis-1/2 p-4">
          <h4 className="font-medium">{t("Shipping address")}</h4>
          <p className="text-muted-foreground mt-2">
            {order.shippingAddress.fullName}<br />
            {order.shippingAddress.address}<br />
            {order.shippingAddress.city}, {order.shippingAddress.postalCode}<br />
            {order.shippingAddress.country}
          </p>
        </div>

        <div className="basis-1/2 p-4 border-l">
          <h4 className="font-medium">{t("Order summary")}</h4>
          <div className="mt-2 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("Items ({count})", { count: order.items.length })}</span>
              <span>${order.items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("Shipping")}</span>
              <span>${(order.shipping ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("Tax")}</span>
              <span>${(order.tax ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-medium">{t("Total")}</span>
              <span className="font-medium">${order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4">
        <h4 className="font-medium mb-4">{t("Order items")}</h4>
        <div className="space-y-4">
          {order.items.map((item) => (
            <m.div
              key={item.product?._id || `order-item-${item._id}`}
              variants={itemAnimation}
              className="flex items-center gap-4 p-3 bg-accent rounded-lg"
            >
              <div className="h-16 w-16 flex-shrink-0 relative">
                {imageError[item.product?._id] ? (
                  <span className="flex h-full w-full items-center justify-center rounded-lg bg-secondary text-center text-[10px] text-muted-foreground">
                    {t("No image")}
                  </span>
                ) : (
                  <Image
                    src={item.product?.images?.[0] || item.product?.image || '/placeholder.jpg'}
                    alt={item.product?.title || 'Product'}
                    width={80}
                    height={80}
                    className="rounded-lg object-cover"
                    onError={() => setImageError(prev => ({ ...prev, [item.product?._id]: true }))}
                  />
                )}
              </div>
              <div className="flex-grow">
                <h5 className="font-medium">{t(item.product?.title || "Product unavailable")}</h5>
                {(item.size || item.color) && (
                  <p className="text-sm text-muted-foreground" data-testid="order-item-variant">
                    {[item.size && `${t("Size")}: ${item.size}`, item.color && `${t("Colour")}: ${t(item.color)}`].filter(Boolean).join(" · ")}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  ${(item.price || 0).toFixed(2)} x {item.quantity}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">${((item.price || 0) * (item.quantity || 0)).toFixed(2)}</p>
              </div>
            </m.div>
          ))}
        </div>
      </div>
    </m.div>
  );
};

export default OrderDetails;