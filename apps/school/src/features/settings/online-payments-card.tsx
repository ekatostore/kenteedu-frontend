"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field, FieldSet } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PasswordInput } from "@repo/ui/password-input";
import { RadioCard } from "@repo/ui/radio-card";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, longDate } from "@/lib/format";

import {
  usePaymentBanks,
  useSaveSettlement,
  useTurnOffOnline,
  type Integrations,
  type SettlementKind,
} from "./extras-api";
import { onlineState, settlementProblems, type SettlementValues } from "./extras";
import { isAdminRole } from "./users";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const fieldError = (failure: unknown, name: string) =>
  failure instanceof ApiError ? failure.fieldErrors?.[name]?.[0] : undefined;

type Payments = Integrations["payments"];

function SettlementForm({
  payments,
  schoolName,
  onDone,
}: {
  payments: Payments;
  schoolName: string;
  onDone: (text: string) => void;
}) {
  const save = useSaveSettlement();
  const current = payments.settlement;
  const [values, setValues] = useState<SettlementValues>({
    kind: (current?.kind as SettlementKind) || "mobile_money",
    bank_code: current?.bank_code ?? "",
    account_number: "",
    business_name: current?.business_name || schoolName,
    password: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof SettlementValues, string>>>({});
  const banks = usePaymentBanks(values.kind);
  const set = (next: Partial<SettlementValues>) => {
    setValues((now) => ({ ...now, ...next }));
    setErrors({});
    if (save.isError) save.reset();
  };
  const error = (name: keyof SettlementValues) => errors[name] ?? fieldError(save.error, name);
  const momo = values.kind === "mobile_money";
  const bankList = banks.data ?? [];

  return (
    <>
      <form
        id="settlement-form"
        onSubmit={(event) => {
          event.preventDefault();
          const found = settlementProblems(values);
          setErrors(found);
          if (Object.keys(found).length > 0) return;
          save.mutate(values, {
            onSuccess: (result) =>
              onDone(
                `Parents can pay online. The money goes to ${result.settlement?.bank_name ?? "your account"} ${result.settlement?.account_number ?? ""}.`,
              ),
          });
        }}
      >
        <DialogBody>
          {save.isError &&
            !["bank_code", "account_number", "password", "kind"].some((name) =>
              fieldError(save.error, name),
            ) && (
              <Alert tone="danger" role="alert">
                {message(save.error)}
              </Alert>
            )}
          <FieldSet legend="Where the money goes" error={error("kind")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <RadioCard
                name="settle-kind"
                value="mobile_money"
                checked={momo}
                onChange={() => set({ kind: "mobile_money", bank_code: "" })}
                title="Mobile Money"
                description="A school MoMo wallet"
              />
              <RadioCard
                name="settle-kind"
                value="ghipss"
                checked={!momo}
                onChange={() => set({ kind: "ghipss", bank_code: "" })}
                title="Bank account"
                description="The school’s bank account"
              />
            </div>
          </FieldSet>
          <Field
            id="settle-bank"
            label={momo ? "Network" : "Bank"}
            required
            error={error("bank_code") ?? (banks.isError ? message(banks.error) : undefined)}
          >
            {(props) => (
              <NativeSelect
                {...props}
                value={values.bank_code}
                disabled={banks.isPending}
                onChange={(event) => set({ bank_code: event.target.value })}
              >
                <option value="">{banks.isPending ? "Loading…" : "Choose"}</option>
                {bankList.map((bank) => (
                  <option key={bank.code} value={bank.code}>
                    {bank.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            id="settle-number"
            label={momo ? "Mobile Money number" : "Account number"}
            required
            hint={
              current ? `Now: ${current.account_number}. Enter the full number again.` : undefined
            }
            error={error("account_number")}
          >
            {(props) => (
              <Input
                {...props}
                inputMode="numeric"
                autoComplete="off"
                placeholder={momo ? "024 123 4567" : "1441000123456"}
                value={values.account_number}
                onChange={(event) => set({ account_number: event.target.value })}
              />
            )}
          </Field>
          <Field
            id="settle-name"
            label="Name on parents’ receipts"
            hint="Shown on Paystack’s page while parents pay."
            error={error("business_name")}
          >
            {(props) => (
              <Input
                {...props}
                maxLength={120}
                value={values.business_name}
                onChange={(event) => set({ business_name: event.target.value })}
              />
            )}
          </Field>
          <Field
            id="settle-password"
            label="Your password"
            required
            hint="To confirm it’s you: this decides where the school’s money goes."
            error={error("password")}
          >
            {(props) => (
              <PasswordInput
                {...props}
                autoComplete="current-password"
                value={values.password}
                onChange={(event) => set({ password: event.target.value })}
              />
            )}
          </Field>
        </DialogBody>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="settlement-form" loading={save.isPending} loadingText="Saving…">
          Save account
        </Button>
      </DialogFooter>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label text-muted">{label}</dt>
      <dd className="font-semibold break-words text-ink">{children}</dd>
    </div>
  );
}

/** The Mobile Money & cards card's body (09/12): where parents' payments settle. */
export function OnlinePaymentsBody({
  payments,
  onNotice,
}: {
  payments: Payments;
  onNotice: (text: string) => void;
}) {
  const { account, can } = useSession();
  const turnOff = useTurnOffOnline();
  const [editing, setEditing] = useState(false);
  const [opened, setOpened] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const state = onlineState(payments);
  const canChange = can("settings", "edit") && isAdminRole(account.role.key);
  const settlement = payments.settlement;
  const open = () => {
    setOpened((n) => n + 1);
    setEditing(true);
  };

  return (
    <div className="flex flex-col gap-4">
      {state === "unavailable" && (
        <p className="font-sans text-body-sm text-ink-soft">
          Online payment isn’t switched on for KenteEdu yet. Parents pay at the fees office.
        </p>
      )}
      {state === "module_off" && (
        <p className="font-sans text-body-sm text-ink-soft">
          Turn on Fees & Payments in{" "}
          <Link href="/settings/modules" className="font-bold underline">
            Modules
          </Link>{" "}
          first.
        </p>
      )}
      {(state === "not_set_up" || state === "off") && (
        <p className="font-sans text-body-sm text-ink-soft">
          {state === "off"
            ? "Online payment is off: parents pay at the fees office."
            : "Parents can’t pay online yet. Add the account the money should go to, and they can pay invoices by Mobile Money or card."}
        </p>
      )}
      {settlement && (
        <dl className="grid gap-x-6 gap-y-3 font-sans text-body-sm sm:grid-cols-2">
          <Row label="Paid into">{settlement.bank_name || settlement.kind_label}</Row>
          <Row label={settlement.kind === "mobile_money" ? "Number" : "Account"}>
            {settlement.account_number}
          </Row>
          <Row label="Account name">{settlement.account_name || "—"}</Row>
          <Row label="Paystack’s fee">
            {payments.school_pays_fee ? "Taken from each payment" : "Paid by KenteEdu"}
          </Row>
          {payments.platform_percent > 0 && (
            <Row label="KenteEdu’s share">{`${payments.platform_percent}% of each payment`}</Row>
          )}
          {settlement.changed_at && (
            <Row label="Last changed">{longDate(settlement.changed_at)}</Row>
          )}
        </dl>
      )}
      {payments.attention_count > 0 && (
        <Alert tone="warning" title={`Online payments to check (${payments.attention_count})`}>
          <ul className="flex flex-col gap-1">
            {payments.attention.map((item) => (
              <li key={item.reference}>
                <Link href={`/fees/invoices/${item.invoice.id}`} className="font-bold underline">
                  {`${item.student} · ${item.invoice.number}`}
                </Link>
                {` · ${cedis(item.amount)}: ${item.problem}`}
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {turnOff.isError && (
        <Alert tone="danger" role="alert">
          {message(turnOff.error)}
        </Alert>
      )}
      {canChange && state !== "unavailable" && state !== "module_off" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={open}>
            {state === "on" ? "Change account" : state === "off" ? "Turn back on" : "Set up"}
          </Button>
          {state === "on" && (
            <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
              Turn off
            </Button>
          )}
        </div>
      )}
      {!canChange && state !== "unavailable" && (
        <p className="font-sans text-caption text-muted">
          A School Admin sets where the money goes.
        </p>
      )}

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent
          title={state === "on" ? "Change where payments go" : "Set up online payments"}
          description="Parents’ payments settle straight to this account through Paystack. Every School Admin is told when it changes."
        >
          <SettlementForm
            key={opened}
            payments={payments}
            schoolName={account.school.name}
            onDone={(text) => {
              onNotice(text);
              setEditing(false);
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent
          title="Turn off online payments?"
          description="Parents won’t see Pay online any more. Payments already made stay recorded."
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={turnOff.isPending}
              loadingText="Turning off…"
              onClick={() =>
                turnOff.mutate(undefined, {
                  onSuccess: () => {
                    setConfirming(false);
                    onNotice("Online payments are off. Parents pay at the fees office.");
                  },
                })
              }
            >
              Turn off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The card's badge. */
export function OnlinePaymentsBadge({ payments }: { payments: Payments }) {
  const state = onlineState(payments);
  if (state === "on") return <Badge tone="success">Parents can pay</Badge>;
  if (state === "off") return <Badge tone="warning">Off</Badge>;
  if (state === "not_set_up") return <Badge tone="info">Not set up</Badge>;
  return <Badge tone="neutral">Not available yet</Badge>;
}
