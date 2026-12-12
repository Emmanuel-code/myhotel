// Single source for hotel contact actions. Replace with the hotel's real
// number at go-live — every Call / WhatsApp button reads from here.
export const HOTEL_PHONE_DISPLAY = "+233 (0) 50 123 4567";
export const HOTEL_PHONE_TEL = "+233501234567";
export const HOTEL_EMAIL = "reservations@yourhotel.com";

export function whatsappLink(message: string): string {
  return `https://wa.me/${HOTEL_PHONE_TEL.replace("+", "")}?text=${encodeURIComponent(message)}`;
}
