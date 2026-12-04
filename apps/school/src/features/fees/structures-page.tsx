"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/dropdown-menu";
import { Field } from "@repo/ui/field";
import { NativeSelect } from "@repo/ui/native-select";
import { Skeleton } from "@repo/ui/skeleton";
import { Copy, Ellipsis, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { FALLBACK_ERROR } from "@/lib/api";
import { cedis, longDate } from "@/lib/format";

import {
  useCopyStructure,
  useDeleteStructure,
  useFeeTerms,
  useStructures,
  type Structure,
} from "./api";
import { FeesFrame } from "./fees-frame";
import { TermPicker } from "./overview-page";

const card = "rounded-2xl border border-line bg-surface-raised p-5 sm:p-6";

function CopyDialog({
  structure,
  onOpenChange,
  onDone,
}: {
  structure: Structure | null;
  onOpenChange: (open: boolean) => void;
  onDone: (copy: Structure) => void;
}) {
  const terms = useFeeTerms();
  const copy = useCopyStructure();
  const others = (terms.data?.results ?? []).filter((term) => term.id !== structure?.term.id);
  const [term, setTerm] = useState("");
  const chosen = term || others[0]?.id || "";
  return (
    <Dialog
      open={structure !== null}
      onOpenChange={(open) => {
        if (!open) {
          copy.reset();
          setTerm("");
        }
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={structure ? `Copy ${structure.name}` : "Copy fee structure"}
        description="The same levels, items and payment rules, as a draft for another term. Set its due date before making it active."
      >
        <DialogBody>
          {copy.isError && (
            <Alert tone="danger" role="alert">
              {copy.error.message || FALLBACK_ERROR}
            </Alert>
          )}
          {others.length === 0 ? (
            <p className="font-sans text-body-sm text-muted">
              There’s no other term to copy to yet. Set up the next term or year first.
            </p>
          ) : (
            <Field id="copy-term" label="Copy to">
              {(props) => (
                <NativeSelect
                  {...props}
                  value={chosen}
                  onChange={(event) => setTerm(event.target.value)}
                >
                  {others.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            disabled={!chosen}
            loading={copy.isPending}
            loadingText="Copying…"
            onClick={() =>
              structure &&
              copy.mutate(
                { id: structure.id, term: chosen },
                {
                  onSuccess: (made) => {
                    onDone(made);
                    onOpenChange(false);
                  },
                },
              )
            }
          >
            <Copy aria-hidden="true" /> Copy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  structure,
  onOpenChange,
  onDone,
}: {
  structure: Structure | null;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const remove = useDeleteStructure();
  return (
    <Dialog
      open={structure !== null}
      onOpenChange={(open) => {
        if (!open) remove.reset();
        onOpenChange(open);
      }}
    >
      <DialogContent
        title={structure ? `Delete ${structure.name}?` : "Delete fee structure"}
        description="Only a fee structure without invoices can be deleted."
      >
        <DialogBody>
          {remove.isError && (
            <Alert tone="danger" role="alert">
              {remove.error.message || FALLBACK_ERROR}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={remove.isPending}
            loadingText="Deleting…"
            onClick={() =>
              structure &&
              remove.mutate(structure.id, {
                onSuccess: () => {
                  onDone(`${structure.name} is deleted.`);
                  onOpenChange(false);
                },
              })
            }
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Structures() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const term = params.get("term") ?? "";
  const list = useStructures(term);
  const [copying, setCopying] = useState<Structure | null>(null);
  const [deleting, setDeleting] = useState<Structure | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const rows = list.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div role="status" className={notice ? "" : "sr-only"}>
        {notice && <Alert tone="success">{notice}</Alert>}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <TermPicker
          id="structures-term"
          value={term}
          onChange={(next) => router.replace(`${pathname}?term=${next}`, { scroll: false })}
        />
        {can("fees", "create") && (
          <Button asChild className="ms-auto">
            <Link href={`/fees/structures/new${term ? `?term=${term}` : ""}`}>
              <Plus aria-hidden="true" /> New fee structure
            </Link>
          </Button>
        )}
      </div>
      {list.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : list.isError ? (
        <Alert tone="danger" role="alert" title="We couldn’t load the fee structures">
          {list.error.message}
        </Alert>
      ) : rows.length === 0 ? (
        <p className={`${card} text-center font-sans text-body-sm text-muted`}>
          No fee structures for this term yet. Make one per group of levels, or copy last term’s.
        </p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((structure) => (
            <li key={structure.id} className={card}>
              <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1 font-sans">
                  <h2 className="font-display text-title text-ink">{structure.name}</h2>
                  <p className="text-body-sm text-ink-soft">
                    {structure.levels.map((level) => level.name).join(", ") || "No levels"}
                    {structure.campus ? ` · ${structure.campus.name}` : ""}
                  </p>
                </div>
                <Badge tone={structure.status === "active" ? "success" : "neutral"}>
                  {structure.status_label || structure.status}
                </Badge>
                {(can("fees", "create") || can("fees", "delete")) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="hover-tint inline-flex size-11 items-center justify-center rounded-lg text-success">
                      <Ellipsis aria-hidden="true" className="size-5" />
                      <span className="sr-only">{`Actions for ${structure.name}`}</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {can("fees", "create") && (
                        <DropdownMenuItem onSelect={() => setCopying(structure)}>
                          <Copy aria-hidden="true" /> Copy to another term
                        </DropdownMenuItem>
                      )}
                      {can("fees", "delete") && structure.invoices === 0 && (
                        <DropdownMenuItem tone="danger" onSelect={() => setDeleting(structure)}>
                          <Trash2 aria-hidden="true" /> Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 font-sans">
                <div>
                  <dt className="text-caption text-muted">Required per student</dt>
                  <dd className="text-body font-bold text-ink">
                    {cedis(structure.required_total)}
                  </dd>
                </div>
                <div>
                  <dt className="text-caption text-muted">Due</dt>
                  <dd className="text-body font-bold text-ink">
                    {structure.due_on ? longDate(structure.due_on) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-caption text-muted">Invoices</dt>
                  <dd className="text-body font-bold text-ink">{structure.invoices}</dd>
                </div>
              </dl>
              <ul className="mt-4 flex flex-col gap-1 border-t border-line pt-3 font-sans text-body-sm">
                {structure.items.map((item) => (
                  <li key={item.name} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate text-ink">{item.name}</span>
                    <span className="text-caption text-muted">
                      {item.required ? item.who_pays_label : `Optional · ${item.who_pays_label}`}
                    </span>
                    <span className="w-24 text-right text-ink tabular-nums">
                      {cedis(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
              {can("fees", "edit") && (
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <Link href={`/fees/structures/${structure.id}`}>
                    <Pencil aria-hidden="true" /> Edit
                    <span className="sr-only">{` ${structure.name}`}</span>
                  </Link>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <CopyDialog
        structure={copying}
        onOpenChange={(open) => {
          if (!open) setCopying(null);
        }}
        onDone={(made) => {
          setNotice(`${made.name} is made for ${made.term.name}, as a draft.`);
          router.push(`/fees/structures/${made.id}`);
        }}
      />
      <DeleteDialog
        structure={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onDone={setNotice}
      />
    </div>
  );
}

/** Fee structures for a term (08/11). */
export function StructuresPage() {
  return (
    <FeesFrame
      tab="structures"
      description="One fee structure for each group of levels, each term."
    >
      <Structures />
    </FeesFrame>
  );
}
