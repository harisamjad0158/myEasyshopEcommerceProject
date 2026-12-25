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
import { Textarea } from "../ui/textarea";
import { Variants, m } from "framer-motion";

const formSchema = z.object({
  title: z.string().min(3, 'Name must be at least 3 characters'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  streetAddress: z.string().min(3, 'Address must be at least 3 characters'),
  city: z.string().min(2, 'City must be at least 2 characters'),
  state: z.string().min(2, 'State must be at least 2 characters'),
  country: z.string().min(2, 'Country must be at least 2 characters'),
  zip: z.string().min(3, 'ZIP code must be at least 3 characters'),
});

export type AddressData = z.infer<typeof formSchema>;

interface ShippingAddressFormProps {
  onFormDataChange: (data: AddressData) => void;
  /** Called after "Save address" passes validation. */
  onSaved?: () => void;
  /** Complete billing address that can be reused with one tap. */
  billingAddress?: AddressData | null;
}

const ShippingAddressForm = ({ onFormDataChange, onSaved, billingAddress }: ShippingAddressFormProps) => {
  const t = useT();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      phone: "",
      streetAddress: "",
      city: "",
      state: "",
      country: "",
      zip: "",
    },
  });

  // Define a submit handler.
  function onSubmit(values: z.infer<typeof formSchema>) {
    // Prevent actual form submission
    onFormDataChange(values);
    onSaved?.();
  }

  const copyBilling = () => {
    if (!billingAddress) return;
    form.reset(billingAddress);
    onSubmit(billingAddress);
  };

  // Update form data on change
  const onFormChange = () => {
    const values = form.getValues();
    onFormDataChange(values);
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "tween",
      },
    },
    exit: { opacity: 0, y: 50 },
  };

  return (
    <div className="shipping-form" data-form-type="shipping">
      <h2 className="text-lg font-semibold mb-4">{t("Shipping Address")}</h2>
      {billingAddress && (
        <Button type="button" variant="outline" className="mb-5 w-full sm:w-auto" onClick={copyBilling}>
          {t("Use my billing address")}
        </Button>
      )}
      <Form {...form}>
        <form className="space-y-4" onChange={onFormChange} onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit(onSubmit)(e);
      }}>
          <div className="flex gap-4 items-center flex-col md:flex-row w-full">
            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="">
                    <FormLabel>{t("Full name")}</FormLabel>
                    <FormControl>
                      <Input autoComplete="name" placeholder={t("Full name")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>

            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Phone")}</FormLabel>
                    <FormControl>
                      <Input type="tel" autoComplete="tel" placeholder={t("Phone number")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>
          </div>

          <div className="flex gap-4 items-center flex-col md:flex-row w-full">
            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Country")}</FormLabel>
                    <FormControl>
                      <Input autoComplete="country-name" placeholder={t("Country")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>
            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("City")}</FormLabel>
                    <FormControl>
                      <Input autoComplete="address-level2" placeholder={t("City")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>
          </div>

          <div className="flex gap-4 items-center flex-col md:flex-row w-full">
            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("State")}</FormLabel>
                    <FormControl>
                      <Input autoComplete="address-level1" placeholder={t("State / region")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>

            <m.div variants={itemVariants} className="w-full md:w-1/2">
              <FormField
                control={form.control}
                name="zip"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Postal code")}</FormLabel>
                    <FormControl>
                      <Input autoComplete="postal-code" placeholder={t("Postal code")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </m.div>
          </div>

          <m.div variants={itemVariants}>
            <FormField
              control={form.control}
              name="streetAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Street Address")}</FormLabel>
                  <FormControl>
                    <Textarea
                      autoComplete="street-address"
                      placeholder={t("House number and street")}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </m.div>
          <div className="flex justify-end">
            <Button type="submit" variant="dark">{t("Save address")}</Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default ShippingAddressForm;
