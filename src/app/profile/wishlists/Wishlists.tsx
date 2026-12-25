"use client";

import { useT } from "@/lib/i18n/client";
import WishlistCard from "@/components/cards/WishlistCard";
import { useAppSelector } from "@/lib/hooks";
import { AnimatePresence, Variants, m } from "framer-motion";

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

const Wishlists = () => {
  const t = useT();
  const { wishlists } = useAppSelector((state) => state.cartSlice);

  return (
    <AnimatePresence>
      <div className="">
        {wishlists.length === 0 && (
          <m.div
            variants={item}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="py-16 w-full flex justify-center items-center text-center text-2xl font-medium"
          >
            <p>{t("No wishlist found!")}</p>
          </m.div>
        )}

        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
          {wishlists.map((w) => (
            <m.div key={w._id} layout>
              <WishlistCard {...w} />
            </m.div>
          ))}
        </div>
      </div>
    </AnimatePresence>
  );
};

export default Wishlists;
