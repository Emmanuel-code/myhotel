export function calcBookingTotals(roomPrice: number, nights: number, extrasTotal: number, promoApplied: boolean) {
  const roomTotal = roomPrice * Math.max(1, nights);
  const discount = promoApplied ? Math.round(roomTotal * 0.1) : 0;
  const taxes = Math.round((roomTotal + extrasTotal - discount) * 0.1);
  return { roomTotal, discount, taxes, total: roomTotal + extrasTotal - discount + taxes };
}
