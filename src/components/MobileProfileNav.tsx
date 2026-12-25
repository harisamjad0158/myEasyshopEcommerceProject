"use client";

import { useT } from "@/lib/i18n/client";
import Logo from "@/assets/Logo";
import { toggleProfileNav } from "@/lib/features/sidebar/sidebarSlice";
import { useAppSelector } from "@/lib/hooks";
import { Variants, m } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useState } from "react";
import { BsCartCheckFill } from "react-icons/bs";
import { CgProfile } from "react-icons/cg";
import { FaHeart } from "react-icons/fa";
import { HiOutlineXMark } from "react-icons/hi2";
import { IoBagCheckOutline, IoLogOut } from "react-icons/io5";
import { useDispatch } from "react-redux";
import Modal from "./Modal";
import { Button } from "./ui/button";
import { setAuthenticated } from "@/lib/features/auth/authSlice";
import { removeCookies } from "@/app/actions";

const ContainerVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.3,
      when: "beforeChildren",
    },
  },
};

const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: "-100%",
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.2,
      type: "tween",
      when: "beforeChildren",
      staggerChildren: 0.1,
    },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.9 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      stiffness: 90,
    },
  },
};

const profileLinks = [
  {
    title: "Profile",
    url: "/profile",
    icon: <CgProfile />,
  },
  {
    title: "My Orders",
    url: "/profile/orders",
    icon: <BsCartCheckFill />,
  },
  {
    title: "My Wishlists",
    url: "/profile/wishlists",
    icon: <FaHeart />,
  },
  {
    title: "Check out",
    url: "/checkout",
    icon: <IoBagCheckOutline />,
  },
];

const MobileProfileNav = () => {
  const t = useT();
  const [isConfirm, setIsConfirm] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { isProfileNavOpen } = useAppSelector((state) => state.sidebarSlice);

  // Ends the session itself (cookie), not only what this screen shows.
  const handleLogout = async () => {
    await removeCookies();
    setIsConfirm(false);
    dispatch(setAuthenticated(false));
    router.push("/login");
  };

  return (
    <>
      {isProfileNavOpen && (
        <m.div
          className={`fixed top-0 left-0 h-screen z-50 w-full`}
          data-testid="mobile-account-menu"
          variants={ContainerVariants}
          initial="hidden"
          animate="visible"
        >
          <div
            className={`fixed top-0 left-0 w-full h-screen bg-ink/50`}
            onClick={() => dispatch(toggleProfileNav())}
          />

          <m.nav
            variants={itemVariants}
            className="sm:max-w-[300px] bg-background px-5 pb-7 top-0 z-20 relative overflow-auto h-full w-full"
          >
            <div className="header flex justify-between items-center py-5 border-b border-input">
              <Logo />

              <button
                type="button"
                className="text-xl p-1 h-9 w-9 rounded-lg hover:bg-secondary flex justify-center items-center" aria-label={t("Close account menu")}
                onClick={() => dispatch(toggleProfileNav())}
                title={t("close")}
              >
                <HiOutlineXMark />
              </button>
            </div>
            <ul onClick={() => dispatch(toggleProfileNav())} className="mt-2">
              {profileLinks.map((link) => (
                <m.li variants={item} key={link.title}>
                  <Link
                    href={link.url}
                    className={`${
                      pathname === link.url ? "text-brand-strong bg-accent" : ""
                    } flex gap-3 items-center cursor-pointer w-full py-2 px-4 hover:bg-accent hover:text-brand-strong`}
                  >
                    <span className="text-xl">{link.icon}</span>
                    <span>{t(link.title)}</span>
                  </Link>
                </m.li>
              ))}

              <m.li variants={item}>
                <button
                  type="button"
                  className="flex gap-3 items-center cursor-pointer w-full py-2 px-4 hover:bg-accent hover:text-brand-strong"
                  onClick={() => setIsConfirm(!isConfirm)}
                >
                  <span className="text-xl">
                    <IoLogOut />
                  </span>
                  <span>{t("Sign out")}</span>
                </button>
              </m.li>
            </ul>
          </m.nav>
        </m.div>
      )}

      {/* logout confirmation */}
      <Modal
        isOpen={isConfirm}
        setIsOpen={setIsConfirm}
        className="w-fit h-fit"
      >
        <div className="p-5 rounded-lg flex flex-col justify-center items-center text-center gap-3">
          <h2 className="text-lg font-semibold">{t("Sign out of EasyShop?")}</h2>
          <div className="flex justify-between items-center gap-4">
            <Button type="button" onClick={() => setIsConfirm(false)}>
              <span>{t("Cancel")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="border-primary hover:bg-primary hover:text-primary-foreground"
              onClick={handleLogout}
            >
              <span>{t("Sign out")}</span>
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default MobileProfileNav;
