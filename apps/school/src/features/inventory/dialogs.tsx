"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StudentPicker, type PickedStudent } from "@/features/guardians/student-picker";
import { isoDay } from "@/features/transport/transport";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useAskStore,
  useItems,
  useMove,
  useRequestAction,
  useSaveAsset,
  useSaveItem,
  type Asset,
  type InventoryOverview,
  type Item,
  type StockRequest,
} from "./api";
import {
  ASSET_STATUSES,
  CONDITIONS,
  MOVES,
  UNITS,
  cedis,
  chargeFor,
  issueDefaults,
  type MoveKind,
} from "./inventory";

export const failureText = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

const money = (value: string) => (value.trim() === "" ? null : value.trim());

function CategoryList({ id, categories }: { id: string; categories: string[] }) {
  return (
    <datalist id={id}>
      {categories.map((name) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  );
}

// --- an item ----------------------------------------------------------------------------------

export function ItemDialog({
  onClose,
  overview,
  item,
}: {
  onClose: () => void;
  overview: InventoryOverview;
  item?: Item;
}) {
  const router = useRouter();
  const save = useSaveItem();
  const [values, setValues] = useState(() => ({
    name: item?.name ?? "",
    category: item?.category ?? "",
    unit: item?.unit ?? "pieces",
    code: item?.code ?? "",
    location: item?.location ?? "",
    reorder_level: String(item?.reorder_level ?? 0),
    price: item?.price ?? "",
    opening: "0",
    notes: item?.notes ?? "",
    active: item?.active ?? true,
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const text = (
    key: "name" | "category" | "code" | "location",
    label: string,
    extra: Record<string, unknown> = {},
  ) => (
    <Field id={`item-${key}`} label={label} required={key === "name"} optional={key !== "name"}>
      {(control) => (
        <Input
          {...control}
          {...extra}
          required={key === "name"}
          value={values[key]}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={item ? "Change item" : "Add a stock item"} size="lg">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body = {
              name: values.name.trim(),
              category: values.category.trim(),
              unit: values.unit.trim() || "pieces",
              code: values.code.trim(),
              location: values.location.trim(),
              reorder_level: Number(values.reorder_level) || 0,
              price: money(values.price),
              notes: values.notes.trim(),
              ...(item ? { active: values.active } : { opening: Number(values.opening) || 0 }),
            };
            save.mutate(
              { id: item?.id, body },
              {
                onSuccess: (saved) => {
                  onClose();
                  if (!item) router.push(`/inventory/items/${saved.id}`);
                },
              },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              {text("name", "Name", { maxLength: 120, placeholder: "Exercise book (A4)" })}
              {text("category", "Category", { maxLength: 60, list: "item-categories" })}
              <Field id="item-unit" label="Counted in">
                {(control) => (
                  <Input
                    {...control}
                    list="item-units"
                    maxLength={20}
                    value={values.unit}
                    onChange={(event) => set({ unit: event.target.value })}
                  />
                )}
              </Field>
              {text("code", "Stock code", { maxLength: 30 })}
              {text("location", "Kept at", { maxLength: 80, placeholder: "Main store, shelf 3" })}
              <Field
                id="item-reorder"
                label="Low-stock level"
                hint="You’re told when stock falls to this. 0: no warning."
              >
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    min={0}
                    value={values.reorder_level}
                    onChange={(event) => set({ reorder_level: event.target.value })}
                  />
                )}
              </Field>
              <Field
                id="item-price"
                label="Price to students"
                hint="Charged on the student’s fees invoice when issued to them."
                optional
              >
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={values.price}
                    onChange={(event) => set({ price: event.target.value })}
                  />
                )}
              </Field>
              {!item && (
                <Field id="item-opening" label="In stock now">
                  {(control) => (
                    <Input
                      {...control}
                      type="number"
                      min={0}
                      value={values.opening}
                      onChange={(event) => set({ opening: event.target.value })}
                    />
                  )}
                </Field>
              )}
            </div>
            <CategoryList id="item-categories" categories={overview.categories} />
            <datalist id="item-units">
              {UNITS.map((unit) => (
                <option key={unit} value={unit} />
              ))}
            </datalist>
            <Field id="item-notes" label="Notes" optional>
              {(control) => (
                <Textarea
                  {...control}
                  rows={2}
                  maxLength={300}
                  value={values.notes}
                  onChange={(event) => set({ notes: event.target.value })}
                />
              )}
            </Field>
            {item && (
              <Switch
                label="Stocked"
                checked={values.active}
                onCheckedChange={(checked) => set({ active: checked })}
              />
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {item ? "Save item" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- a movement -------------------------------------------------------------------------------

type Party = "student" | "staff" | "other";

const PARTIES: { value: Party; label: string }[] = [
  { value: "student", label: "A student" },
  { value: "staff", label: "Staff" },
  { value: "other", label: "Other" },
];

export function MoveDialog({
  onClose,
  item,
  kind,
  overview,
}: {
  onClose: () => void;
  item: Item;
  kind: MoveKind;
  overview: InventoryOverview;
}) {
  const save = useMove(item.id);
  const [today] = useState(() => isoDay(new Date()));
  const [party, setParty] = useState<Party>("student");
  const [student, setStudent] = useState<PickedStudent[]>([]);
  const [values, setValues] = useState({
    quantity: "1",
    counted: String(item.quantity),
    date: today,
    staff: "",
    other: "",
    supplier: "",
    unit_cost: "",
    reference: "",
    note: "",
    charge: true,
  });
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const move = MOVES.find((entry) => entry.value === kind);
  const withParty = kind === "issued" || kind === "returned";
  const quantity = Number(values.quantity) || 0;
  const charge =
    kind === "issued" && party === "student" && values.charge
      ? chargeFor(item.price, quantity)
      : null;
  const tooMany = (kind === "issued" || kind === "written_off") && quantity > item.quantity;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={`${move?.label ?? "Record"} · ${item.name}`}
        description={`${item.quantity} ${item.unit} in stock.`}
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body: Record<string, unknown> = {
              date: values.date,
              note: values.note.trim(),
              reference: values.reference.trim(),
            };
            if (kind === "adjusted") body.counted = Number(values.counted) || 0;
            else body.quantity = quantity;
            if (kind === "received") {
              body.supplier = values.supplier.trim();
              body.unit_cost = money(values.unit_cost);
            }
            if (withParty) {
              if (party === "student") body.student = student[0]?.id ?? null;
              if (party === "staff") body.staff = values.staff || null;
              if (party === "other") body.other = values.other.trim();
              if (kind === "issued") body.charge = party === "student" && values.charge;
            }
            save.mutate({ kind, body }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              {kind === "adjusted" ? (
                <Field
                  id="move-counted"
                  label="Counted on the shelf"
                  hint={`The difference from ${item.quantity} is recorded.`}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="number"
                      min={0}
                      required
                      value={values.counted}
                      onChange={(event) => set({ counted: event.target.value })}
                    />
                  )}
                </Field>
              ) : (
                <Field
                  id="move-quantity"
                  label={`How many ${item.unit}`}
                  error={tooMany ? `Only ${item.quantity} in stock.` : undefined}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="number"
                      min={1}
                      required
                      value={values.quantity}
                      onChange={(event) => set({ quantity: event.target.value })}
                    />
                  )}
                </Field>
              )}
              <Field id="move-date" label="Date">
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    max={today}
                    required
                    value={values.date}
                    onChange={(event) => set({ date: event.target.value || today })}
                  />
                )}
              </Field>
            </div>
            {kind === "received" && (
              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="move-supplier" label="Supplier" optional>
                  {(control) => (
                    <Input
                      {...control}
                      maxLength={100}
                      value={values.supplier}
                      onChange={(event) => set({ supplier: event.target.value })}
                    />
                  )}
                </Field>
                <Field id="move-cost" label="Cost each" optional>
                  {(control) => (
                    <Input
                      {...control}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={values.unit_cost}
                      onChange={(event) => set({ unit_cost: event.target.value })}
                    />
                  )}
                </Field>
                <Field id="move-reference" label="Delivery note" optional>
                  {(control) => (
                    <Input
                      {...control}
                      maxLength={60}
                      value={values.reference}
                      onChange={(event) => set({ reference: event.target.value })}
                    />
                  )}
                </Field>
              </div>
            )}
            {withParty && (
              <div className="flex flex-col gap-4">
                <FilterChips
                  label={kind === "issued" ? "Issue to" : "From"}
                  chips={PARTIES}
                  value={party}
                  onChange={setParty}
                />
                {party === "student" && (
                  <StudentPicker
                    idPrefix="move-student"
                    label="Student"
                    single
                    picked={student}
                    onChange={setStudent}
                  />
                )}
                {party === "staff" && (
                  <Field id="move-staff" label="Member of staff">
                    {(control) => (
                      <NativeSelect
                        {...control}
                        required
                        value={values.staff}
                        onChange={(event) => set({ staff: event.target.value })}
                      >
                        <option value="">Choose</option>
                        {overview.staff.map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.full_name}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                )}
                {party === "other" && (
                  <Field id="move-other" label="Department, place or event">
                    {(control) => (
                      <Input
                        {...control}
                        required={kind === "issued"}
                        maxLength={100}
                        placeholder="Science department"
                        value={values.other}
                        onChange={(event) => set({ other: event.target.value })}
                      />
                    )}
                  </Field>
                )}
                {kind === "issued" && party === "student" && item.price && (
                  <Checkbox
                    label={`Charge on the fees invoice (${cedis(chargeFor(item.price, quantity) ?? "0")})`}
                    checked={values.charge}
                    onChange={(event) => set({ charge: event.target.checked })}
                  />
                )}
              </div>
            )}
            <Field
              id="move-note"
              label={kind === "written_off" ? "Why" : "Note"}
              optional={kind !== "written_off"}
            >
              {(control) => (
                <Input
                  {...control}
                  required={kind === "written_off"}
                  maxLength={200}
                  placeholder={kind === "written_off" ? "Damaged by rain" : undefined}
                  value={values.note}
                  onChange={(event) => set({ note: event.target.value })}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                tooMany ||
                (withParty && kind === "issued" && party === "student" && !student.length)
              }
              loading={save.isPending}
              loadingText="Saving…"
            >
              {charge ? `${move?.label} and charge ${cedis(charge)}` : (move?.label ?? "Save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- asking the store -------------------------------------------------------------------------

interface Line {
  key: string;
  item: string;
  quantity: string;
}

export function RequestDialog({ onClose }: { onClose: () => void }) {
  const ask = useAskStore();
  const items = useItems({ page_size: "100" });
  const [lines, setLines] = useState<Line[]>([{ key: "first", item: "", quantity: "1" }]);
  const [purpose, setPurpose] = useState("");
  const [neededBy, setNeededBy] = useState("");
  const catalogue = items.data?.results ?? [];
  const chosen = lines.filter((line) => line.item && Number(line.quantity) > 0);
  const set = (key: string, next: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...next } : line)));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title="Ask the store"
        description="The storekeeper is told, and you’ll hear back when it’s ready or declined."
        size="lg"
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            ask.mutate(
              {
                lines: chosen.map((line) => ({ item: line.item, quantity: Number(line.quantity) })),
                purpose: purpose.trim(),
                needed_by: neededBy || null,
              },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {ask.isError && (
              <Alert tone="danger" role="alert">
                {failureText(ask.error)}
              </Alert>
            )}
            <ol className="flex flex-col gap-3">
              {lines.map((line, index) => {
                const item = catalogue.find((entry) => entry.id === line.item);
                const taken = new Set(
                  lines.filter((other) => other.key !== line.key).map((o) => o.item),
                );
                return (
                  <li
                    key={line.key}
                    className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-end"
                  >
                    <label className="flex flex-col gap-1 font-sans text-label text-ink">
                      {`Item ${index + 1}`}
                      <NativeSelect
                        value={line.item}
                        disabled={items.isPending}
                        onChange={(event) => set(line.key, { item: event.target.value })}
                      >
                        <option value="">{items.isPending ? "Loading…" : "Choose an item"}</option>
                        {catalogue
                          .filter((entry) => !taken.has(entry.id))
                          .map((entry) => (
                            <option key={entry.id} value={entry.id}>
                              {`${entry.name} (${entry.quantity} ${entry.unit} in stock)`}
                            </option>
                          ))}
                      </NativeSelect>
                    </label>
                    <label className="flex flex-col gap-1 font-sans text-label text-ink">
                      {item ? `How many ${item.unit}` : "How many"}
                      <Input
                        type="number"
                        min={1}
                        value={line.quantity}
                        onChange={(event) => set(line.key, { quantity: event.target.value })}
                      />
                    </label>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={lines.length === 1}
                      onClick={() =>
                        setLines((current) => current.filter((other) => other.key !== line.key))
                      }
                    >
                      <Trash2 aria-hidden="true" />
                      <span className="sr-only">{`Remove item ${index + 1}`}</span>
                    </Button>
                  </li>
                );
              })}
            </ol>
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() =>
                setLines((current) => [
                  ...current,
                  { key: `line-${Date.now()}-${Math.random()}`, item: "", quantity: "1" },
                ])
              }
            >
              <Plus aria-hidden="true" /> Another item
            </Button>
            <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
              <Field id="request-purpose" label="What it’s for" optional>
                {(control) => (
                  <Input
                    {...control}
                    maxLength={200}
                    placeholder="JHS 2 science practical"
                    value={purpose}
                    onChange={(event) => setPurpose(event.target.value)}
                  />
                )}
              </Field>
              <Field id="request-needed" label="Needed by" optional>
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    value={neededBy}
                    onChange={(event) => setNeededBy(event.target.value)}
                  />
                )}
              </Field>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={chosen.length === 0}
              loading={ask.isPending}
              loadingText="Sending…"
            >
              Send request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function IssueRequestDialog({
  onClose,
  found,
}: {
  onClose: () => void;
  found: StockRequest;
}) {
  const act = useRequestAction();
  const [quantities, setQuantities] = useState(() => issueDefaults(found.lines));
  const [note, setNote] = useState("");
  const any = found.lines.some((line) => Number(quantities[line.id]) > 0);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={`Issue to ${found.requested_by || "staff"}`}
        description={found.purpose || undefined}
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            act.mutate(
              {
                id: found.id,
                action: "issue",
                body: {
                  lines: found.lines.map((line) => ({
                    line: line.id,
                    quantity: Number(quantities[line.id]) || 0,
                  })),
                  note: note.trim(),
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {act.isError && (
              <Alert tone="danger" role="alert">
                {failureText(act.error)}
              </Alert>
            )}
            <ul className="flex flex-col gap-3">
              {found.lines.map((line) => (
                <li
                  key={line.id}
                  className="grid items-end gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_8rem]"
                >
                  <div className="font-sans">
                    <p className="text-body font-bold text-ink">{line.item.name}</p>
                    <p className="text-body-sm text-ink-soft">
                      {`Asked for ${line.quantity} · ${line.in_stock} ${line.unit} in stock`}
                    </p>
                  </div>
                  <label className="flex flex-col gap-1 font-sans text-label text-ink">
                    Issue now
                    <Input
                      type="number"
                      min={0}
                      max={Math.min(line.quantity, line.in_stock)}
                      value={quantities[line.id] ?? "0"}
                      onChange={(event) =>
                        setQuantities((current) => ({ ...current, [line.id]: event.target.value }))
                      }
                    />
                  </label>
                </li>
              ))}
            </ul>
            <Field id="issue-note" label="Note to them" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={200}
                  placeholder="The rest when the delivery comes."
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!any} loading={act.isPending} loadingText="Issuing…">
              Issue
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- an asset ---------------------------------------------------------------------------------

export function AssetDialog({
  onClose,
  overview,
  asset,
}: {
  onClose: () => void;
  overview: InventoryOverview;
  asset?: Asset;
}) {
  const router = useRouter();
  const save = useSaveAsset();
  const [values, setValues] = useState(() => ({
    tag: asset?.tag ?? "",
    name: asset?.name ?? "",
    category: asset?.category ?? "",
    serial_number: asset?.serial_number ?? "",
    location: asset?.location ?? "",
    custodian: asset?.custodian?.id ?? "",
    condition: asset?.condition ?? "good",
    status: asset?.status ?? "in_use",
    purchased_on: asset?.purchased_on ?? "",
    cost: asset?.cost ?? "",
    supplier: asset?.supplier ?? "",
    warranty_until: asset?.warranty_until ?? "",
    notes: asset?.notes ?? "",
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const input = (
    key: "tag" | "name" | "category" | "serial_number" | "location" | "supplier",
    label: string,
    extra: Record<string, unknown> = {},
  ) => (
    <Field id={`asset-${key}`} label={label} required={key === "name"} optional={key !== "name"}>
      {(control) => (
        <Input
          {...control}
          {...extra}
          required={key === "name"}
          value={values[key]}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  );
  const dateInput = (key: "purchased_on" | "warranty_until", label: string) => (
    <Field id={`asset-${key}`} label={label} optional>
      {(control) => (
        <Input
          {...control}
          type="date"
          value={values[key]}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={asset ? `Change ${asset.tag}` : "Add an asset"} size="lg">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body = {
              ...values,
              tag: values.tag.trim(),
              custodian: values.custodian || null,
              purchased_on: values.purchased_on || null,
              warranty_until: values.warranty_until || null,
              cost: money(values.cost),
            };
            save.mutate(
              { id: asset?.id, body },
              {
                onSuccess: (saved) => {
                  onClose();
                  if (!asset) router.push(`/inventory/assets/${saved.id}`);
                },
              },
            );
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              {input("name", "Name", { maxLength: 120, placeholder: "HP ProBook laptop" })}
              {input("tag", "Tag", { maxLength: 20, placeholder: overview.next_tag })}
              {input("category", "Category", { maxLength: 60, list: "asset-categories" })}
              {input("serial_number", "Serial number", { maxLength: 60 })}
              {input("location", "Where it is", { maxLength: 80, placeholder: "ICT lab" })}
              <Field id="asset-custodian" label="In the care of" optional>
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.custodian}
                    onChange={(event) => set({ custodian: event.target.value })}
                  >
                    <option value="">Nobody</option>
                    {overview.staff.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field id="asset-condition" label="Condition">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.condition}
                    onChange={(event) => set({ condition: event.target.value })}
                  >
                    {CONDITIONS.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field id="asset-status" label="Status">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.status}
                    onChange={(event) => set({ status: event.target.value })}
                  >
                    {ASSET_STATUSES.map((entry) => (
                      <option key={entry.value} value={entry.value}>
                        {entry.label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              {dateInput("purchased_on", "Bought on")}
              <Field id="asset-cost" label="Cost" optional>
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={values.cost}
                    onChange={(event) => set({ cost: event.target.value })}
                  />
                )}
              </Field>
              {input("supplier", "Supplier", { maxLength: 100 })}
              {dateInput("warranty_until", "Warranty until")}
            </div>
            <CategoryList id="asset-categories" categories={overview.categories} />
            <Field id="asset-notes" label="Notes" optional>
              {(control) => (
                <Textarea
                  {...control}
                  rows={2}
                  maxLength={300}
                  value={values.notes}
                  onChange={(event) => set({ notes: event.target.value })}
                />
              )}
            </Field>
            {!asset && (
              <p className="font-sans text-body-sm text-ink-soft">
                {`Leave the tag empty for the next one (${overview.next_tag}), or type the label already on it.`}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {asset ? "Save asset" : "Add asset"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
