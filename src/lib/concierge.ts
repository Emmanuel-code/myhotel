import { rooms } from "@/data/hotel";
import { HOTEL_PHONE_DISPLAY } from "@/lib/contact";
import type { HotelBrand } from "@/hooks/useHotelBrand";

/** Room summary sent to the AI edge function so answers use real demo data. */
export const roomSummary = rooms.map((r) => ({ name: r.name, price: r.price, capacity: r.capacity }));

export function conciergeGreeting(brand: HotelBrand): string {
  return `Hello and welcome to ${brand.name}${brand.town ? `, ${brand.town}` : ""}! I am your 24/7 AI Concierge. How may I assist you with reservations, dining, amenities, or local experiences today?`;
}

/**
 * Offline fallback when the ai-concierge edge function is unreachable.
 * Uses the personalized brand, the single contact source, and live room
 * data — and stays honest: reserve online, pay at the hotel. No online
 * payment is taken on this site.
 */
export function conciergeFallback(brand: HotelBrand, text: string): string {
  const lower = text.toLowerCase();
  const where = brand.town ? `${brand.name} in ${brand.town}` : brand.name;
  const cheapest = Math.min(...rooms.map((r) => r.price));

  if (/suite|room|price|villa|stay|book|reserve/.test(lower)) {
    const list = rooms.map((r) => `${r.name} — GH₵${r.price}/night (sleeps ${r.capacity})`).join("; ");
    return `At ${where} we offer: ${list}. Prices are per night. You can reserve online here and pay at the hotel when you arrive — no payment is taken on this website. See photos on our Rooms page, or call ${HOTEL_PHONE_DISPLAY} and we will help you book.`;
  }
  if (/pay|momo|paystack|card|cash|money/.test(lower)) {
    return `Reserve online here, then pay at the hotel on arrival — cash, MoMo, or card at the front desk. No payment is taken on this website, and online payment is not switched on yet. Questions? Call ${HOTEL_PHONE_DISPLAY}.`;
  }
  if (/dining|food|restaurant|breakfast|lunch|dinner|eat/.test(lower)) {
    return `The ${brand.name} restaurant serves Ghanaian and continental dishes, and breakfast is available for guests. For today's menu or a table, call ${HOTEL_PHONE_DISPLAY} or ask at the front desk.`;
  }
  if (/attraction|visit|tour|cathedral|paga|excursion|nearby|see/.test(lower)) {
    if (/navrongo/i.test(brand.town)) {
      return `${where} is close to the Navrongo Mud Cathedral, Paga Crocodile Sanctuary, and Sirigu pottery village. Ask our front desk at ${HOTEL_PHONE_DISPLAY} and we will help arrange a visit.`;
    }
    return `Our front desk at ${where} will gladly point you to the best places to visit around ${brand.town || "town"} and help arrange transport. Call ${HOTEL_PHONE_DISPLAY}.`;
  }
  if (/check.?in|check.?out|arrive|leave/.test(lower)) {
    return `Check-in at ${where} is from 2:00 PM and check-out is by 11:00 AM. Early check-in or late check-out can be arranged on request — call ${HOTEL_PHONE_DISPLAY}.`;
  }
  if (/phone|call|contact|whatsapp|number/.test(lower)) {
    return `You can reach ${where} on ${HOTEL_PHONE_DISPLAY} — call or WhatsApp, any time.`;
  }
  return `Thank you for asking! ${where} offers rooms from GH₵${cheapest}/night, a restaurant, and 24/7 front-desk service. Reserve online here and pay at the hotel on arrival. For anything specific, call ${HOTEL_PHONE_DISPLAY}.`;
}
