"use client";

import { useT } from "@/lib/i18n/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { AnimatePresence, Variants, m } from "framer-motion";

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

const formSchema = z
  .object({
    oldPassword: z.string().min(8, "Passoword at least 8 characters"),
    newPassword: z.string().min(8, "Passoword at least 8 characters"),
    confirmPassword: z.string().min(8, "Passoword at least 8 characters"),
  })
  .refine((data) => data.confirmPassword === data.newPassword, {
    message: "Password not match",
    path: ["confirmPassword"],
  });

const ChangePassword = () => {
  const t = useT();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {},
  });

  // Define a submit handler.
  function onSubmit() {
    // No update endpoint exists in the API yet; the submit button is disabled.
  }

  return (
    <AnimatePresence>
      <m.div
        variants={ContainerVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="change-passoword"
      >
        <m.h1 variants={item} className="text-3xl font-semibold mb-6">
          {t("Change Password")}
        </m.h1>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <m.div variants={item}>
              <FormField
                control={form.control}
                name="oldPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Old Password")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("Old Password")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>

            <m.div variants={item}>
              <FormField
                control={form.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("New Password")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("New password")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>

            <m.div variants={item}>
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Confirm Password")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("Confirm password")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>

            <div className="flex justify-end">
              <div className="flex flex-col items-start gap-2">
                <Button type="submit" disabled aria-describedby="form-unavailable-note">
                  {t("Change password")}
                </Button>
                <p id="form-unavailable-note" className="text-sm text-foreground/70">
                  {t("Password changes aren’t available online yet. Contact support if you need to reset your password.")}
                </p>
              </div>
            </div>
          </form>
        </Form>
      </m.div>
    </AnimatePresence>
  );
};

export default ChangePassword;
