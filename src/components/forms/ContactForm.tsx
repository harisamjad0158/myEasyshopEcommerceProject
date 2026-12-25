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
import { CONTACT_EMAIL } from "@/lib/contact";


const formSchema = z.object({
  name: z
    .string()
    .min(2, "Name must contain at least 2 character(s)")
    .max(20, "Name must contain at most 20 character(s)"),
  email: z
    .string({ error: "Email is Required" })
    .email("Please enter your valid email address"),
  message: z
    .string({ error: "Message is required" })
    .min(2, "Message is required")
    .max(300, "Message less than or equal to 300 characters"),
});

const ContactForm = () => {
  const t = useT();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      message: "",
    },
  });

  // Define a submit handler.
  function onSubmit(values: z.infer<typeof formSchema>) {
    // No messaging API exists: hand the message to the visitor's email app.
    const subject = encodeURIComponent(`EasyShop enquiry from ${values.name}`);
    const body = encodeURIComponent(`${values.message}\n\nReply to: ${values.email}`);
    window.location.assign(`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`);
  }

  return (
    <div className="contact-form">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Full Name")}</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder={t("Your name")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Email")}</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder={t("you@example.com")} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Message")}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t("Type your message here.")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">{t("Open in email app")}</Button>
            <p className="text-xs text-foreground/70">
              {t("Your message opens in your email app, ready to send.")}
            </p>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default ContactForm;
