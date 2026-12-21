# EasyShop storefront design system

The storefront uses a quiet, minimal look: mostly white surfaces, a cool light-gray second layer and one gold accent. Visual inspiration came from the open-source Nextmerce template. No template code was copied; every component was written for this codebase.

## Colour

The HSL tokens in `globals.css` are converted exactly from the hex values below, and every contrast ratio was computed from those hex values.

Tokens live in `src/app/globals.css` as HSL CSS variables and are exposed to Tailwind in `tailwind.config.ts`.

| Role | Hex | Token / class | Share |
| --- | --- | --- | --- |
| Page background, cards | `#FFFFFF` | `--background`, `bg-background` | ~70% |
| Section bands, image wells, inputs | `#F5F6F8` | `--secondary`, `bg-secondary`, `bg-surface` | ~20% |
| Accent: primary buttons, active chips, logo | `#FFC400` | `--primary`, `bg-primary`, `bg-brand` | ~10% |
| Soft accent (selected payment, promo tile) | `#FFF6D6` | `--brand-soft`, `bg-brand-soft` | rare |
| Accent text: eyebrows, links | `#8A6500` | `--brand-strong`, `text-brand-strong` | text only |
| Primary text, dark buttons, overlays | `#1F2937` | `--foreground`, `text-ink`, `bg-ink` | |
| Muted text | `#6B7280` | `--muted-foreground` | |
| Borders | `#E5E7EB` | `--border` | |
| Focus ring | `#B38600` | `--ring` | |

### Contrast (WCAG 2.2)

| Pair | Ratio | Result |
| --- | --- | --- |
| Ink on white | 14.68 : 1 | AAA |
| Ink on gold (button label) | 9.19 : 1 | AAA |
| Muted on white | 4.83 : 1 | AA |
| Muted on `#F5F6F8` | 4.47 : 1 | AA for large text only, so body copy on gray uses `text-foreground/70` (about 5.1 : 1) |
| Ink on soft gold `#FFF6D6` | 13.56 : 1 | AAA |
| Brand-strong on white | 5.33 : 1 | AA |
| Focus ring on white | 3.32 : 1 | Meets the 3 : 1 rule for non-text elements |
| White on gold | 1.60 : 1 | **Never use.** Gold buttons always take ink text (`text-primary-foreground`). |

## Typography

- **Font:** Inter, loaded with `next/font` and `display: swap`. Exposed as `--font-sans`, the Tailwind default.
- **Headings:** `font-semibold` with tight tracking. The page h1 is `text-3xl`/`text-4xl`; section headings use `.es-heading`.
- **Eyebrow labels:** `.es-eyebrow` is 11–12 px, uppercase, wide tracking, in `text-brand-strong`.

## Layout

- **Container:** `.es-container` is max 1320 px wide, with 16, 24 and 32 px gutters at the mobile, sm and lg breakpoints.
- **Sections:** `.es-section` provides vertical rhythm. Alternate bands use `bg-secondary`.
- **Product grid:** `.grid-layout` has 2 columns on mobile, 3 from md and 4 from xl, with a 12–20 px gap.
- **Radius:** `--radius` is 0.75 rem. Cards use `rounded-xl` and inputs and buttons `rounded-lg`.
- **Shadows:** `shadow-card` and `shadow-card-hover` are subtle; the header uses `shadow-header`.

## Components

| Component | File | Notes |
| --- | --- | --- |
| Button | `components/ui/button.tsx` | Variants: default (gold), dark, outline, secondary, ghost, link, destructive. Heights are 44 px by default, 36 px small and 48 px large. |
| Input | `components/ui/input.tsx` | 44 px tall with a gold focus ring. |
| Product card | `components/cards/StoreProductCard.tsx` | One card for every shop. Square image, or 3:4 for books. Includes a wishlist toggle with `aria-pressed`, the old price only when it is higher than the current price, and an add-to-cart control that becomes a quantity stepper. |
| Header | `components/Navbar.tsx` | Has a utility strip, a main row (logo, search, account, wishlist, cart) and a category row from lg up. Below lg there is a mobile search row. |
| Mobile navigation | `MobileBottomMenu.tsx`, `MobileMenu.tsx` | Bottom bar plus a full menu dialog that closes on Escape. |
| Cart drawer | `components/AddedCart.tsx` | Dialog that closes on Escape and moves focus to its close button. Includes quantity controls and a subtotal. |
| Empty and error states | `components/StateMessage.tsx` | `role="status"` or `role="alert"`, with an optional action link. |
| Skeletons | `components/loader/*` | Shown while data loads; they reserve the same space so the layout doesn't shift. |
| Auth shell | `components/auth/AuthShell.tsx` | Form card, plus a benefits panel from lg up. |

## Interaction and accessibility rules

- **Skip link and focus:** a skip link leads to `#main-content`, and every control shows a visible `:focus-visible` ring.
- **Motion:** honour `prefers-reduced-motion`. Use no motion beyond short fades and a 150 ms drawer slide.
- **Honest UI:** no popups, countdowns or fake urgency. Discounts appear only where the data has `oldPrice > price`, and ratings come only from the product data.
- **No dead controls:** every control does something real. Features with no backend (profile edit, password change) are shown disabled, with a note saying why.
- **Forms:** every field has a visible label and an `autoComplete` attribute. Errors are announced with `role="alert"`, never with `alert()`.
- **Touch targets:** at least 40 px, and 44 px for primary actions.
