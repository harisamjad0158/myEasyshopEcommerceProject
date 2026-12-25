import { getT } from "@/lib/i18n/server";
import ContactForm from "@/components/forms/ContactForm";
import {
  CONTACT_COUNTRY,
  CONTACT_EMAIL,
  CONTACT_NAME,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
  whatsAppHref,
} from "@/lib/contact";
import { Mail, MapPin, MessageCircle, Phone, User } from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | EasyShop",
  description: "Get in touch with the EasyShop team.",
};

const details = [
  { Icon: User, label: "Contact", value: CONTACT_NAME },
  { Icon: Phone, label: "Phone", value: CONTACT_PHONE, href: CONTACT_PHONE_HREF },
  { Icon: MessageCircle, label: "WhatsApp", value: "Chat with us", href: whatsAppHref() },
  { Icon: Mail, label: "Email", value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
  { Icon: MapPin, label: "Location", value: CONTACT_COUNTRY },
];

const ContactPage = async () => {
  const t = await getT();
  return (
    <div>
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-9">
          <p className="es-eyebrow">{t("Contact")}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
            {t("We're here to help")}
          </h1>
          <p className="mt-1.5 text-foreground/70">
            {t("Questions about an order or a product? Send us a message.")}
          </p>
        </div>
      </div>

      <div className="es-container grid gap-8 pb-16 pt-8 md:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <aside className="space-y-4">
          {details.map(({ Icon, label, value, href }) => (
            <div key={label} className="flex items-start gap-4 rounded-xl border border-border p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">{t(label)}</h2>
                {href ? (
                  <a href={href} className="text-sm text-foreground/75 hover:text-foreground hover:underline">
                    {value}
                  </a>
                ) : (
                  <p className="text-sm text-foreground/75">{value}</p>
                )}
              </div>
            </div>
          ))}
        </aside>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h2 className="mb-5 text-lg font-semibold">{t("Send a message")}</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
