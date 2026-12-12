import { describe, it, expect } from "vitest";
import { calcBookingTotals } from "./booking";
describe("calcBookingTotals", () => {
  it("room + extras + 10% tax", () => {
    expect(calcBookingTotals(500, 3, 75, false)).toEqual({ roomTotal: 1500, discount: 0, taxes: 158, total: 1733 });
  });
  it("demo promo takes 10% off room before tax", () => {
    expect(calcBookingTotals(500, 2, 0, true)).toEqual({ roomTotal: 1000, discount: 100, taxes: 90, total: 990 });
  });
  it("nights floor at 1", () => { expect(calcBookingTotals(500, 0, 0, false).roomTotal).toBe(500); });
});
