"use client";

import { useT } from "@/lib/i18n/client";
import { removeCookies } from "@/app/actions";
import { setAuthenticated } from "@/lib/features/auth/authSlice";
import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch } from "react-redux";
import Modal from "../Modal";
import { Button } from "../ui/button";

const links = [
  {
    title: "Profile",
    url: "/profile",
  },
  {
    title: "Change Password",
    url: "/profile/change-password",
  },
  {
    title: "My Orders",
    url: "/profile/orders",
  },
  {
    title: "My Wishlists",
    url: "/profile/wishlists",
  },
];

const ProfileSidebar = () => {
  const t = useT();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const router = useRouter();

  const [isConfirm, setIsConfirm] = useState(false);

  const handleLogout = async () => {
    await removeCookies();
    dispatch(setAuthenticated(false));
    setIsConfirm(false);
    router.push("/");
  };

  return (
    <>
      <nav className="p-3" aria-label={t("Account")}>
        <p className="es-eyebrow px-3 pb-2 pt-2">{t("My account")}</p>
        <AnimatePresence>
          <ul className="space-y-0.5">
            {links.map((link) => (
              <li key={link.url} className="relative">
                <Link
                  href={link.url}
                  aria-current={pathname === link.url ? "page" : undefined}
                  className={`${
                    pathname === link.url ? "bg-secondary font-semibold text-foreground" : "text-foreground/80"
                  } block rounded-lg px-4 py-2.5 text-sm transition-colors hover:bg-secondary hover:text-foreground`}
                >
                  {t(link.title)}
                </Link>
                {pathname === link.url && (
                  <m.div
                    transition={{ type: "spring" }}
                    className="absolute left-0 top-1.5 h-[calc(100%-12px)] w-1 rounded-full bg-primary"
                  />
                )}
              </li>
            ))}

            <li className="mt-2 border-t border-border pt-2">
              <button
                type="button"
                className="block w-full rounded-lg px-4 py-2.5 text-left text-sm text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
                onClick={() => setIsConfirm(!isConfirm)}
              >
                {t("Sign out")}
              </button>
            </li>
          </ul>
        </AnimatePresence>
      </nav>

      {/* logout confirmation */}
      <Modal
        isOpen={isConfirm}
        setIsOpen={setIsConfirm}
        className="w-fit h-fit"
      >
        <div className="flex max-w-sm flex-col items-center gap-2 p-6 text-center">
          <h2 className="text-lg font-semibold">{t("Sign out of EasyShop?")}</h2>
          <p className="text-sm text-muted-foreground">{t("Your cart stays saved on this device.")}</p>
          <div className="mt-3 flex items-center gap-3">
            <Button type="button" variant="outline" onClick={() => setIsConfirm(false)}>
              {t("Cancel")}
            </Button>
            <Button type="button" variant="dark" onClick={handleLogout}>
              {t("Sign out")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ProfileSidebar;
