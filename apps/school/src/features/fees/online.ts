import { fromPesewas, toPesewas } from "./fees";

/** Paying online: the amount a parent chose, checked the way the API checks it. Pure. */

export interface ChoiceLike {
  key: string;
  amount: string;
}

export interface OptionsLike {
  balance: string;
  minimum: string;
  allow_part: boolean;
  choices: ChoiceLike[];
}

/** The amount to pay: a listed choice, or "other" with what was typed. */
export function chosenAmount(options: OptionsLike, choice: string, other: string): string {
  if (choice === "other") return other.trim();
  return options.choices.find((item) => item.key === choice)?.amount ?? "";
}

/** null when the amount is fine, else the sentence to show. */
export function amountProblem(options: OptionsLike, amount: string): string | null {
  const pesewas = toPesewas(amount);
  if (pesewas === null || pesewas <= 0) return "Enter an amount in cedis, such as 250.00.";
  const listed = options.choices.some((item) => toPesewas(item.amount) === pesewas);
  if (listed) return null;
  const balance = toPesewas(options.balance) ?? 0;
  if (pesewas > balance) return `That’s more than the balance (GH₵ ${options.balance}).`;
  if (!options.allow_part && pesewas !== balance) {
    return `This invoice needs the full balance (GH₵ ${options.balance}) in one payment.`;
  }
  if (pesewas < (toPesewas(options.minimum) ?? 0)) {
    return `Pay at least GH₵ ${options.minimum}.`;
  }
  return null;
}

/** What the amount is sent as: always two places ("250" → "250.00"). */
export function amountToSend(amount: string): string {
  const pesewas = toPesewas(amount);
  return pesewas === null ? amount : fromPesewas(pesewas);
}

/** The first choice offered (an early-payment price when there is one). */
export function defaultChoice(options: OptionsLike): string {
  return options.choices[0]?.key ?? "other";
}

export type CheckoutStatus = "pending" | "paid" | "failed" | "abandoned" | "attention";

/** The note shown after Paystack sends the parent back. */
export function checkoutText(
  status: CheckoutStatus,
  receipt: string | null,
  message = "",
): { tone: "info" | "success" | "warning" | "danger"; title: string; body: string } {
  switch (status) {
    case "paid":
      return {
        tone: "success",
        title: "Payment received",
        body: receipt
          ? `Thank you. Receipt ${receipt} is below, and a copy is on its way to you.`
          : "Thank you. Your receipt is on its way.",
      };
    case "pending":
      return {
        tone: "info",
        title: "Waiting for the payment",
        body: "Approve it on your phone if you paid by Mobile Money. This page checks again by itself.",
      };
    case "attention":
      return {
        tone: "warning",
        title: "Paid, but the school needs to look at it",
        body: `${message || "The money arrived but couldn’t go on this invoice."} The fees office has been told and will sort it out.`,
      };
    case "abandoned":
      return {
        tone: "danger",
        title: "The payment wasn’t finished",
        body: "Nothing was taken. You can try again.",
      };
    default:
      return {
        tone: "danger",
        title: "The payment didn’t go through",
        body: `${message ? `${message}. ` : ""}Nothing was taken. You can try again.`,
      };
  }
}
