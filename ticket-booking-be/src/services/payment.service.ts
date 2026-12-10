export class PaymentFailedError extends Error {
  constructor(message = "Payment processing failed") {
    super(message);
    this.name = "PaymentFailedError";
  }
}

export const processPayment = async (
  amount: number,
  result: "SUCCESS" | "FAILURE" = "SUCCESS",
): Promise<boolean> => {
  if (amount <= 0) {
    throw new Error("Invalid payment amount");
  }

  if (result === "FAILURE") {
    throw new PaymentFailedError();
  }

  return true;
};
