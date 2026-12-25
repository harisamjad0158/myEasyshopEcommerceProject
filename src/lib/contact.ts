/** Shop contact details, shown on the contact page and in the footer. */
export const CONTACT_NAME = "Haris Amjad";
export const CONTACT_PHONE = "0151517451";
/** International form of the German number for tel: links. */
export const CONTACT_PHONE_HREF = "tel:+49151517451";
/** WhatsApp number: country code + number, digits only (as wa.me expects). */
export const CONTACT_WHATSAPP = "49151517451";
export const whatsAppHref = (text = "Hello EasyShop, I have a question about a product.") =>
  `https://wa.me/${CONTACT_WHATSAPP}?text=${encodeURIComponent(text)}`;
export const CONTACT_COUNTRY = "Germany";
export const CONTACT_EMAIL = "alipeco90@gmail.com";
