import Logo from "@/assets/Logo";
import { STOREFRONT_SHOPS } from "@/lib/storefront";
import { PackageCheck, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";

const accountLinks = [
  { title: "Sign in", url: "/login" },
  { title: "Create account", url: "/register" },
  { title: "My account", url: "/profile" },
  { title: "My orders", url: "/profile/orders" },
  { title: "Wishlist", url: "/profile/wishlists" },
];

const helpLinks = [
  { title: "All shops", url: "/shops" },
  { title: "Offers", url: "/offers" },
  { title: "Contact us", url: "/contact" },
  { title: "Checkout", url: "/checkout" },
];

const assurances = [
  {
    Icon: Wallet,
    title: "Cash on delivery",
    text: "Pay when your order arrives.",
  },
  {
    Icon: ShieldCheck,
    title: "Secure account",
    text: "Sign-in sessions use HTTP-only cookies.",
  },
  {
    Icon: PackageCheck,
    title: "Order history",
    text: "Every order is listed in your account.",
  },
];

const FooterColumn = ({
  title,
  links,
}: {
  title: string;
  links: { title: string; url: string }[];
}) => (
  <div>
    <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    <ul className="mt-4 space-y-2.5">
      {links.map((link) => (
        <li key={link.url}>
          <Link
            href={link.url}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {link.title}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const Footer = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-border bg-background">
      {/* Assurance strip */}
      <div className="border-b border-border bg-secondary">
        <ul className="es-container grid gap-4 py-6 sm:grid-cols-3">
          {assurances.map(({ Icon, title, text }) => (
            <li key={title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background text-foreground shadow-card">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-sm text-foreground/70">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="es-container grid grid-cols-2 gap-10 py-12 md:grid-cols-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Everyday essentials from eight specialist shops, with one cart and
            one checkout.
          </p>
        </div>

        <FooterColumn
          title="Shop"
          links={STOREFRONT_SHOPS.slice(0, 5).map((s) => ({
            title: s.label,
            url: `/shops/${s.slug}`,
          }))}
        />
        <FooterColumn title="Account" links={accountLinks} />
        <FooterColumn title="Help" links={helpLinks} />
      </div>

      <div className="border-t border-border">
        <div className="es-container flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} EasyShop. All rights reserved.</p>
          <p>
            Based on the open-source{" "}
            <a
              href="https://github.com/iemafzalhassan/EasyShop"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground/80 underline-offset-4 hover:underline"
            >
              EasyShop project
            </a>{" "}
            by Md. Afzal Hassan Ehsani, released under the MIT License.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
