import { Link, useLocation } from "react-router-dom";
import { Phone, MessageCircle, CalendarCheck } from "lucide-react";
import { HOTEL_PHONE_TEL, whatsappLink } from "@/lib/contact";
import { useHotelBrand } from "@/hooks/useHotelBrand";

/**
 * Sticky Call / WhatsApp / Book bar for guests on phones — how Ghana
 * guests actually reach a hotel. Hidden in admin, auth and booking
 * (booking has its own Continue bar; staff screens need the space).
 */
export default function MobileActionBar() {
  const { pathname } = useLocation();
  const { brand } = useHotelBrand();
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/booking") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/invoice")
  ) return null;

  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium tracking-wide";
  return (
    <>
      <div className="h-[56px] md:hidden" aria-hidden="true" />
      <nav
        aria-label="Quick contact"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-foreground text-background border-t border-background/15 shadow-[0_-4px_24px_rgba(0,0,0,0.25)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex">
          <a href={`tel:${HOTEL_PHONE_TEL}`} className={item}>
            <Phone className="w-5 h-5" aria-hidden="true" /> Call
          </a>
          <a
            href={whatsappLink(`Hello ${brand.name}, I would like to ask about a room.`)}
            target="_blank" rel="noreferrer"
            className={`${item} border-x border-background/15`}
          >
            <MessageCircle className="w-5 h-5" aria-hidden="true" /> WhatsApp
          </a>
          <Link to="/booking" className={`${item} bg-primary text-primary-foreground font-semibold`}>
            <CalendarCheck className="w-5 h-5" aria-hidden="true" /> Book now
          </Link>
        </div>
      </nav>
    </>
  );
}
