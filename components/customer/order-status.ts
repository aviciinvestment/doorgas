export function canShowPayNow(
  orderStatus: string,
  paymentStatus: string | null | undefined,
): boolean {
  if (paymentStatus === "SUCCESS") return false;
  return orderStatus === "PENDING_PAYMENT" || orderStatus === "CANCELLED";
}
