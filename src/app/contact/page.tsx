import ContactForm, { CONTACT_EMAIL } from "@/components/forms/ContactForm";
import { Mail, MapPin, Phone } from "lucide-react";
import { Metadata } from "next";
import { FaGithub, FaLinkedinIn, FaTwitter } from "react-icons/fa";

export const metadata: Metadata = {
  title: "Contact | EasyShop",
  description: "Get in touch with the EasyShop team.",
};

// Contact details carried over unchanged from the original EasyShop project.
const details = [
  { Icon: MapPin, label: "Address", value: "Bihar, India" },
  { Icon: Phone, label: "Phone", value: "+91 9400344657", href: "tel:+919400344657" },
  { Icon: Mail, label: "Email", value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
];

const socials = [
  { Icon: FaGithub, label: "GitHub", href: "https://github.com/iemafzalhassan" },
  { Icon: FaLinkedinIn, label: "LinkedIn", href: "https://www.linkedin.com/in/iemafzalhassan" },
  { Icon: FaTwitter, label: "Twitter", href: "https://twitter.com/iemafzalhassan" },
];

const ContactPage = () => {
  return (
    <div>
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-9">
          <p className="es-eyebrow">Contact</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
            We&apos;re here to help
          </h1>
          <p className="mt-1.5 text-foreground/70">
            Questions about an order or a product? Send us a message.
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
                <h2 className="text-sm font-semibold">{label}</h2>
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
          <div className="pt-2">
            <h2 className="text-sm font-semibold">Follow</h2>
            <div className="mt-3 flex gap-2">
              {socials.map(({ Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border transition-colors hover:bg-secondary"
                >
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </aside>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h2 className="mb-5 text-lg font-semibold">Send a message</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
