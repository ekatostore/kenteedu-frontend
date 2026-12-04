"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { Switch } from "@repo/ui/switch";
import { Textarea } from "@repo/ui/textarea";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StudentPicker, type PickedStudent } from "@/features/guardians/student-picker";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useAddBoarder,
  useChangeBoarder,
  useHostel,
  useSaveExeat,
  useSaveHostel,
  type Boarder,
  type Exeat,
  type Hostel,
  type HostelOverview,
} from "./api";
import { EXEAT_KINDS, GENDERS, localInput, weekendTimes } from "./hostel";

export const failureText = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

// --- a hostel ---------------------------------------------------------------------------------

export function HostelDialog({
  onClose,
  overview,
  hostel,
}: {
  onClose: () => void;
  overview: HostelOverview;
  hostel?: Hostel;
}) {
  const router = useRouter();
  const save = useSaveHostel();
  const [values, setValues] = useState(() => ({
    name: hostel?.name ?? "",
    gender: hostel?.gender ?? "female",
    master: hostel?.master?.id ?? "",
    staff: (hostel?.staff ?? []).map((person) => person.id),
    fee: hostel?.fee ?? "",
    notes: hostel?.notes ?? "",
    active: hostel?.active ?? true,
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={hostel ? "Change hostel" : "Add a hostel"} size="lg">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body = {
              name: values.name.trim(),
              gender: values.gender,
              master: values.master || null,
              staff: values.staff.filter((id) => id !== values.master),
              fee: values.fee === "" ? null : values.fee,
              notes: values.notes.trim(),
              active: values.active,
              ...(hostel ? {} : { rooms: [] }),
            };
            save.mutate(
              { id: hostel?.id, body },
              {
                onSuccess: (saved) => {
                  onClose();
                  if (!hostel) router.push(`/hostel/${saved.id}`);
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
              <Field id="hostel-name" label="Name" required>
                {(control) => (
                  <Input
                    {...control}
                    required
                    maxLength={80}
                    placeholder="Yaa Asantewaa House"
                    value={values.name}
                    onChange={(event) => set({ name: event.target.value })}
                  />
                )}
              </Field>
              <Field id="hostel-gender" label="For">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.gender}
                    onChange={(event) => set({ gender: event.target.value })}
                  >
                    {GENDERS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field id="hostel-master" label="Housemaster or housemistress" optional>
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.master}
                    onChange={(event) => set({ master: event.target.value })}
                  >
                    <option value="">Nobody yet</option>
                    {overview.staff.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field
                id="hostel-fee"
                label="Boarding fee a term"
                hint="Empty: the fee structure’s Boarders amount."
                optional
              >
                {(control) => (
                  <Input
                    {...control}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={values.fee}
                    onChange={(event) => set({ fee: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-sans text-label text-ink">
                Other house staff <span className="font-normal text-muted">(optional)</span>
              </legend>
              <p className="font-sans text-body-sm text-ink-soft">
                Assistants and matrons. They grant exeats and take the roll call, like the
                housemaster.
              </p>
              <div className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-line p-3 sm:grid-cols-2">
                {overview.staff
                  .filter((person) => person.id !== values.master)
                  .map((person) => (
                    <Checkbox
                      key={person.id}
                      label={person.full_name}
                      checked={values.staff.includes(person.id)}
                      onChange={(event) =>
                        set({
                          staff: event.target.checked
                            ? [...values.staff, person.id]
                            : values.staff.filter((id) => id !== person.id),
                        })
                      }
                    />
                  ))}
              </div>
            </fieldset>
            <Field id="hostel-notes" label="Notes" optional>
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
            {hostel && (
              <Switch
                label="In use"
                checked={values.active}
                onCheckedChange={(checked) => set({ active: checked })}
              />
            )}
            <p className="font-sans text-body-sm text-ink-soft">
              House staff use the app for exeats and the roll call, so they need staff accounts.
              Teachers who run a hostel keep their Teacher role.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              {hostel ? "Save hostel" : "Add hostel"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- a bed ------------------------------------------------------------------------------------

export function BoarderDialog({
  onClose,
  hostels,
  boarder,
  hostelId = "",
  student: given,
}: {
  onClose: () => void;
  hostels: Hostel[];
  /** Changing this boarder; leave out to add one. */
  boarder?: Boarder;
  hostelId?: string;
  /** Adding this student (from their profile). */
  student?: PickedStudent;
}) {
  const [student, setStudent] = useState<PickedStudent[]>(given ? [given] : []);
  const [hostel, setHostel] = useState(boarder?.hostel.id ?? hostelId);
  const [room, setRoom] = useState(boarder?.room?.id ?? "");
  const [bed, setBed] = useState(boarder?.bed ?? "");
  const detail = useHostel(hostel, Boolean(hostel));
  const add = useAddBoarder();
  const change = useChangeBoarder();
  const saving = boarder ? change : add;
  const full = saving.error instanceof ApiError && saving.error.code === "room_full";
  const live = hostels.filter((item) => item.active || item.id === boarder?.hostel.id);

  const save = (overCapacity: boolean) => {
    const body = { hostel, room: room || null, bed: bed.trim(), over_capacity: overCapacity };
    if (boarder) change.mutate({ id: boarder.id, body }, { onSuccess: onClose });
    else add.mutate({ ...body, student: student[0]?.id }, { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={
          boarder
            ? `Move ${boarder.student.full_name}`
            : given
              ? `Give ${given.name} a bed`
              : "Give a student a bed"
        }
        description={
          boarder
            ? "Moving to another hostel ends this stay last night and starts the new one, so the fees follow."
            : "They’re billed the hostel’s boarding fee from the next invoices."
        }
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save(false);
          }}
        >
          <DialogBody>
            {saving.isError && (
              <Alert tone={full ? "warning" : "danger"} role="alert">
                {failureText(saving.error)}
                {full && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => save(true)}
                  >
                    Add anyway
                  </Button>
                )}
              </Alert>
            )}
            {!boarder && !given && (
              <StudentPicker
                idPrefix="boarder-student"
                label="Student"
                single
                picked={student}
                onChange={setStudent}
              />
            )}
            <Field id="boarder-hostel" label="Hostel">
              {(control) => (
                <NativeSelect
                  {...control}
                  required
                  value={hostel}
                  onChange={(event) => {
                    setHostel(event.target.value);
                    setRoom("");
                    setBed("");
                    saving.reset();
                  }}
                >
                  <option value="">Choose a hostel</option>
                  {live.map((item) => (
                    <option key={item.id} value={item.id}>
                      {`${item.name} (${item.gender_label})`}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              <Field id="boarder-room" label="Room" optional>
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={room}
                    disabled={!hostel}
                    onChange={(event) => {
                      setRoom(event.target.value);
                      saving.reset();
                    }}
                  >
                    <option value="">No room yet</option>
                    {(detail.data?.rooms ?? []).map((item) => (
                      <option key={item.id} value={item.id}>
                        {`${item.name} · ${item.taken ?? 0} of ${item.beds} beds`}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field id="boarder-bed" label="Bed" optional>
                {(control) => (
                  <Input
                    {...control}
                    maxLength={10}
                    placeholder="12B"
                    disabled={!room}
                    value={bed}
                    onChange={(event) => setBed(event.target.value)}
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
              disabled={!hostel || (!boarder && student.length === 0)}
              loading={saving.isPending}
              loadingText="Saving…"
            >
              {boarder ? "Save changes" : "Give bed"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- an exeat ---------------------------------------------------------------------------------

export function ExeatDialog({
  onClose,
  hostels,
  exeat,
  hostelId = "",
  studentId = "",
}: {
  onClose: () => void;
  /** The hostels this person runs. */
  hostels: Hostel[];
  /** Changing (or extending) this exeat. */
  exeat?: Exeat;
  hostelId?: string;
  studentId?: string;
}) {
  const save = useSaveExeat();
  const out = exeat?.status === "out";
  const [hostel, setHostel] = useState(exeat?.hostel.id ?? (hostelId || hostels[0]?.id || ""));
  const [values, setValues] = useState(() => {
    const usual = weekendTimes(new Date());
    return {
      student: exeat?.student.id ?? studentId,
      kind: exeat?.kind ?? "weekend",
      reason: exeat?.reason ?? "",
      collected_by: exeat?.collected_by ?? "",
      leaves_at: exeat ? localInput(new Date(exeat.leaves_at)) : usual.leaves,
      due_back_at: exeat ? localInput(new Date(exeat.due_back_at)) : usual.back,
    };
  });
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const detail = useHostel(hostel, !exeat && Boolean(hostel));
  const boarders = detail.data?.boarder_list ?? [];
  const late = values.due_back_at <= values.leaves_at;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={
          exeat
            ? out
              ? `Extend ${exeat.student.full_name}’s exeat`
              : "Change exeat"
            : "Grant an exeat"
        }
        description={
          exeat
            ? undefined
            : "The family is told in the app; when the student leaves and comes back they also get a text."
        }
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const times = {
              leaves_at: new Date(values.leaves_at).toISOString(),
              due_back_at: new Date(values.due_back_at).toISOString(),
            };
            const body = out
              ? { due_back_at: times.due_back_at }
              : {
                  ...(exeat ? {} : { student: values.student }),
                  kind: values.kind,
                  reason: values.reason.trim(),
                  collected_by: values.collected_by.trim(),
                  ...times,
                };
            save.mutate({ id: exeat?.id, body }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            {!exeat && (
              <div className="grid gap-5 sm:grid-cols-2">
                {hostels.length > 1 && (
                  <Field id="exeat-hostel" label="Hostel">
                    {(control) => (
                      <NativeSelect
                        {...control}
                        value={hostel}
                        onChange={(event) => {
                          setHostel(event.target.value);
                          set({ student: "" });
                        }}
                      >
                        {hostels.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                )}
                <Field id="exeat-student" label="Boarder">
                  {(control) => (
                    <NativeSelect
                      {...control}
                      required
                      value={values.student}
                      disabled={detail.isPending}
                      onChange={(event) => set({ student: event.target.value })}
                    >
                      <option value="">{detail.isPending ? "Loading…" : "Choose a boarder"}</option>
                      {boarders.map((row) => (
                        <option key={row.student.id} value={row.student.id}>
                          {[row.student.full_name, row.student.class_name]
                            .filter(Boolean)
                            .join(" · ")}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
              </div>
            )}
            {!out && (
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="exeat-kind" label="Kind">
                  {(control) => (
                    <NativeSelect
                      {...control}
                      value={values.kind}
                      onChange={(event) => set({ kind: event.target.value })}
                    >
                      {EXEAT_KINDS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </Field>
                <Field id="exeat-collected" label="Collected by" optional>
                  {(control) => (
                    <Input
                      {...control}
                      maxLength={100}
                      placeholder="Mother, Akosua Boateng"
                      value={values.collected_by}
                      onChange={(event) => set({ collected_by: event.target.value })}
                    />
                  )}
                </Field>
                <Field id="exeat-leaves" label="Leaves">
                  {(control) => (
                    <Input
                      {...control}
                      type="datetime-local"
                      required
                      value={values.leaves_at}
                      onChange={(event) => set({ leaves_at: event.target.value })}
                    />
                  )}
                </Field>
                <Field
                  id="exeat-back"
                  label="Due back"
                  error={late ? "They must be due back after they leave." : undefined}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="datetime-local"
                      required
                      value={values.due_back_at}
                      onChange={(event) => set({ due_back_at: event.target.value })}
                    />
                  )}
                </Field>
              </div>
            )}
            {out && (
              <Field
                id="exeat-back"
                label="Due back"
                error={late ? "They must be due back after they leave." : undefined}
              >
                {(control) => (
                  <Input
                    {...control}
                    type="datetime-local"
                    required
                    value={values.due_back_at}
                    onChange={(event) => set({ due_back_at: event.target.value })}
                  />
                )}
              </Field>
            )}
            {!out && (
              <Field id="exeat-reason" label="Reason" optional>
                {(control) => (
                  <Textarea
                    {...control}
                    rows={2}
                    maxLength={200}
                    value={values.reason}
                    onChange={(event) => set({ reason: event.target.value })}
                  />
                )}
              </Field>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={late || (!exeat && !values.student)}
              loading={save.isPending}
              loadingText="Saving…"
            >
              {exeat ? "Save" : "Grant exeat"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
