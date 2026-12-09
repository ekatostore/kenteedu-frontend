import { isGhanaPhone } from "@/lib/phone";

export const MAX_STUDENTS = 100_000;

export type Method = "momo" | "card" | "bank";

const METHODS: readonly Method[] = ["momo", "card", "bank"];

export function isMethod(value: string): value is Method {
  return (METHODS as readonly string[]).includes(value);
}

export function startingPlan(
  wanted: string | null,
  plans: readonly { code: string }[],
  renewsOn: string,
): string {
  if (wanted && plans.some((plan) => plan.code === wanted)) return wanted;
  if (plans.some((plan) => plan.code === renewsOn)) return renewsOn;
  return plans[0]?.code ?? "";
}

export function startingMethod(saved: string, online: boolean): Method {
  const method: Method = isMethod(saved) ? saved : "momo";
  if (!online) return "bank";
  return method;
}

export function parseStudents(value: string): number | null {
  const digits = value.replace(/[\s,]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  return Number(digits);
}

export function studentsProblem(value: string, counted: number): string | null {
  const students = parseStudents(value);
  if (students === null || students < 1) return "Enter how many students to bill.";
  if (students < counted) {
    return `There are ${counted.toLocaleString("en-GH")} active students today. Bill at least that many.`;
  }
  if (students > MAX_STUDENTS)
    return `That’s more than ${MAX_STUDENTS.toLocaleString("en-GH")} students.`;
  return null;
}

export interface PaymentChoice {
  method: Method;
  network: string;
  phone: string;
}

export type PaymentErrors = Partial<Record<"method" | "network" | "phone", string>>;

export function paymentProblems(choice: PaymentChoice, online: boolean): PaymentErrors {
  const errors: PaymentErrors = {};
  if (choice.method !== "bank" && !online) {
    errors.method = "Online payment isn’t available right now. Choose bank transfer.";
  }
  if (choice.method === "momo") {
    if (!choice.network) errors.network = "Choose the network.";
    if (!isGhanaPhone(choice.phone))
      errors.phone = "Enter the Mobile Money number, like 024 551 2093.";
  }
  return errors;
}

export function planEstimate(price: string, students: number): number {
  const each = Number(price);
  return Number.isFinite(each) ? Math.round(each * students * 100) / 100 : 0;
}

export function payLabel(method: Method, balance: number, amount: string): string {
  if (balance <= 0) return "Confirm";
  if (method === "bank") return "Email me the invoice";
  return `Pay ${amount}`;
}

export function primaryAction(notice: { action: string } | null, per: string | undefined): string {
  if (notice?.action === "renew") return "Renew now";
  if (notice?.action === "pay") return "Pay now";
  if (notice?.action === "choose_plan") return "Choose a plan";
  return per === "year" ? "Pay next year early" : "Pay next term early";
}

export function verificationText(
  status: string,
  receipt: string | null,
): {
  tone: "success" | "info" | "danger";
  title: string;
  body: string;
} {
  if (status === "paid") {
    return {
      tone: "success",
      title: "Payment received. Thank you!",
      body: receipt
        ? `Your receipt is ${receipt}. We’ve emailed it to your billing contact too.`
        : "We’ve emailed the receipt to your billing contact.",
    };
  }
  if (status === "pending") {
    return {
      tone: "info",
      title: "Waiting for the payment to go through…",
      body: "Approve it on your phone if you paid by Mobile Money. This page checks again by itself.",
    };
  }
  return {
    tone: "danger",
    title: status === "abandoned" ? "The payment wasn’t finished" : "The payment didn’t go through",
    body: "Try again, or choose bank transfer. If money left your account, contact KenteEdu support.",
  };
}
