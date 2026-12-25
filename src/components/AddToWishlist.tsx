"use client";

import { useT } from "@/lib/i18n/client";
import { toggleToWishlists } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { AnimatePresence, Variants, m } from "framer-motion";
import { IoIosHeartEmpty, IoMdHeart } from "react-icons/io";
import { useDispatch } from "react-redux";

const ContainerVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.1,
      when: "beforeChildren",
      staggerChildren: 0.1,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      when: "afterChildren",
    },
  },
};

const item: Variants = {
  hidden: { opacity: 0, scale: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring",
    },
  },
  exit: {
    scale: 0,
    opacity: 0,
  },
};

type AddToWishlistProps = {
  product: AllProduct;
};

const AddToWishlist = ({ product }: AddToWishlistProps) => {
  const t = useT();
  const { wishlists } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();

  const isProductInWishlist = wishlists.some(
    (wishlist) => wishlist._id === product._id
  );

  return (
    <AnimatePresence mode="wait">
      <m.div
        variants={ContainerVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        role="button"
        tabIndex={0}
        aria-pressed={isProductInWishlist}
        aria-label={isProductInWishlist ? t("Remove from wishlist") : t("Save to wishlist")}
        className="text-xl rounded-full h-11 w-11 shrink-0 p-0 border border-border cursor-pointer bg-background hover:bg-secondary flex justify-center items-center transition-colors"
        onClick={() => dispatch(toggleToWishlists(product))}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            dispatch(toggleToWishlists(product));
          }
        }}
      >
        {isProductInWishlist && (
          <m.div className="text-brand-strong" variants={item}>
            <IoMdHeart />
          </m.div>
        )}

        {!isProductInWishlist && (
          <m.div variants={item}>
            <IoIosHeartEmpty />
          </m.div>
        )}
      </m.div>
    </AnimatePresence>
  );
};

export default AddToWishlist;
