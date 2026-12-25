"use client";

import Modal from "@/components/Modal";
import StateMessage from "@/components/StateMessage";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useLocale, useT } from "@/lib/i18n/client";
import { Trash2 } from "lucide-react";
import OrderDetails from "@/components/profile/OrderDetails";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Variants, m } from "framer-motion";
import { useEffect, useState } from "react";
import { Order } from "@/types/order";

const item: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      stiffness: 90,
    },
  },
  exit: {
    opacity: 0,
    x: "100%",
  },
};

const Orders = () => {
  const t = useT();
  const locale = useLocale();
  const { toast } = useToast();
  const [toRemove, setToRemove] = useState<Order | null>(null);
  const [removing, setRemoving] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const ordersPerPage = 5;

  const [reloadKey, setReloadKey] = useState(0);

  // Load a page of orders; state is only updated in the promise callback.
  useEffect(() => {
    let active = true;
    fetch(`/api/orders?page=${page}&limit=${ordersPerPage}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch orders");
        }
        return data as { orders: Order[] };
      })
      .then((data) => {
        if (!active) return;
        if (page === 1) {
          setOrders(data.orders);
          setSelectedOrder(data.orders[0] ?? null);
        } else {
          setOrders((prev) => [...prev, ...data.orders]);
        }
        setHasMore(data.orders.length === ordersPerPage);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to fetch orders");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setHasMore(true);
    setPage(1);
    setReloadKey((key) => key + 1);
  };

  const removeOrder = async () => {
    if (!toRemove || removing) return;
    setRemoving(true);
    try {
      const response = await fetch(`/api/orders/${toRemove._id}?remove=true`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The order could not be removed. Please try again.");
      }
      setToRemove(null);
      toast({ title: "Order removed" });
      handleRefresh();
    } catch (err: unknown) {
      setToRemove(null);
      toast({
        variant: "destructive",
        title: err instanceof Error ? err.message : "The order could not be removed. Please try again.",
      });
    } finally {
      setRemoving(false);
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">{t("Loading orders…")}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-red-500 text-center">{t(error)}</div>
        <button 
          onClick={handleRefresh}
          className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          {t("Try again")}
        </button>
      </div>
    );
  }

  if (orders.length === 0 && !loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <StateMessage
          title={t("No orders yet")}
          description={t("When you place an order, it appears here.")}
          action={{ label: t("Start shopping"), href: "/shops" }}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">{t("My orders")}</h1>
        <button 
          onClick={handleRefresh}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          {t("Refresh")}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {orders.map((order) => (
            <m.div
              key={order._id}
              variants={item}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={() => setSelectedOrder(order)}
              className={`cursor-pointer ${selectedOrder?._id === order._id ? "ring-2 ring-primary" : ""}`}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {t("Order #{id}", { id: order._id.slice(-6) })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("Status")}</span>
                      <span className="capitalize">{t(order.status)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("Order date")}</span>
                      <span>{new Date(order.createdAt).toLocaleDateString(locale === "de" ? "de-DE" : "en-GB")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("Total")}</span>
                      <span>${order.total.toFixed(2)}</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-2 w-full gap-2 text-destructive sm:w-fit"
                      aria-label={t("Remove order #{id}", { id: order._id.slice(-6) })}
                      data-testid="remove-order"
                      onClick={(event) => {
                        event.stopPropagation();
                        setToRemove(order);
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {t("Remove order")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </m.div>
          ))}
          
          {hasMore && !loading && (
            <button
              onClick={() => {
                setLoading(true);
                setPage(prev => prev + 1);
              }}
              className="w-full py-2 bg-secondary text-brand-strong rounded-md hover:bg-secondary/90"
            >
              {t("Load more orders")}
            </button>
          )}
          
          {loading && (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          )}
        </div>

        <div className="bg-secondary p-6 rounded-lg">
          {selectedOrder ? (
            <OrderDetails order={selectedOrder} />
          ) : (
            <div className="text-center text-muted-foreground">
              {t("Select an order to view details")}
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={toRemove !== null} setIsOpen={() => setToRemove(null)} className="h-fit w-fit">
        <div className="flex max-w-sm flex-col items-center gap-2 p-6 text-center">
          <h2 className="text-lg font-semibold">{t("Remove this order?")}</h2>
          <p className="text-sm text-muted-foreground">
            {toRemove?.status === "pending"
              ? t("This cancels the order and removes it from your list. This cannot be undone.")
              : t("This removes the order from your list. This cannot be undone.")}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Button type="button" variant="outline" onClick={() => setToRemove(null)}>
              {t("Keep order")}
            </Button>
            <Button type="button" variant="dark" onClick={removeOrder} disabled={removing} data-testid="confirm-remove-order">
              {removing ? t("Removing…") : t("Remove order")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Orders;
