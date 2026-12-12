import { describe, expect, it } from "vitest";
import { conciergeFallback, conciergeGreeting } from "./concierge";
import { HOTEL_PHONE_DISPLAY } from "./contact";

const brand = { name: "SK Royal Hotel", town: "Navrongo" };

describe("concierge fallback", () => {
  it("greets with the personalized hotel name and town", () => {
    expect(conciergeGreeting(brand)).toContain("SK Royal Hotel, Navrongo");
  });
  it("answers rooms with real data prices and pay-at-hotel honesty", () => {
    const a = conciergeFallback(brand, "What rooms and prices?");
    expect(a).toContain("SK Royal Hotel in Navrongo");
    expect(a).toContain("GH₵220/night");
    expect(a).toContain("pay at the hotel");
    expect(a).not.toMatch(/paystack/i);
    expect(a).toContain(HOTEL_PHONE_DISPLAY);
  });
  it("never claims online payment is live", () => {
    const a = conciergeFallback(brand, "Can I pay with Paystack MoMo online?");
    expect(a).toContain("No payment is taken on this website");
    expect(a).not.toContain("Your Hotel");
  });
});
