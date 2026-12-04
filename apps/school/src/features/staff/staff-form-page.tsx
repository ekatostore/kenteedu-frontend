"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { cn } from "@repo/ui/cn";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { Check, Plus, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { Section } from "@/features/profile/security-cards";
import { useRoles } from "@/features/settings/api";
import { RequiresAccess } from "@/features/shell/status-pages";
import { useClassOptions } from "@/features/students/api";
import { FALLBACK_ERROR } from "@/lib/api";

import {
  useAddStaff,
  useDepartments,
  useStaffMember,
  useSubjects,
  useUpdateStaff,
  type StaffMember,
} from "./api";
import {
  addStaffInput,
  classesForSubject,
  CONTRACTS,
  emptyStaff,
  TITLES,
  updateStaffInput,
  validateStaff,
  type AccessValues,
  type FormErrors,
  type StaffValues,
  type TeachingRow,
} from "./staff-form";

function isoToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function valuesFrom(member: StaffMember): StaffValues {
  return {
    title: member.title,
    first_name: member.first_name,
    last_name: member.last_name,
    gender: member.gender,
    phone: member.phone,
    email: member.email,
    date_of_birth: member.date_of_birth ?? "",
    ghana_card_number: member.ghana_card_number,
    ssnit_number: member.ssnit_number,
    staff_id: member.staff_id,
    staff_type: member.staff_type,
    department: member.department?.id ?? "",
    position: member.position,
    date_joined: member.date_joined ?? "",
    contract: member.contract || "full_time",
    qualification: member.qualification,
  };
}

const FIELD_NAMES = [
  "title",
  "first_name",
  "last_name",
  "gender",
  "phone",
  "email",
  "date_of_birth",
  "ghana_card_number",
  "ssnit_number",
  "staff_id",
  "staff_type",
  "department",
  "position",
  "date_joined",
  "contract",
  "qualification",
  "role",
  "class_teacher_of",
  "teaching",
];

function TeachingEditor({
  rows,
  onChange,
}: {
  rows: TeachingRow[];
  onChange: (rows: TeachingRow[]) => void;
}) {
  const subjects = useSubjects(true);
  const classes = useClassOptions();
  if (subjects.isPending || classes.isPending) return <Skeleton className="h-24 rounded-xl" />;
  if (subjects.isError || classes.isError) {
    return (
      <p className="font-sans text-body-sm text-muted">
        Subjects can be assigned later in Subjects.
      </p>
    );
  }
  const update = (index: number, row: TeachingRow) =>
    onChange(rows.map((item, i) => (i === index ? row : item)));
  return (
    <div className="flex flex-col gap-5">
      {rows.map((row, index) => {
        const subject = subjects.data.find((item) => item.id === row.subject);
        const options = subject ? classesForSubject(classes.data, subject.levels) : [];
        return (
          <div key={index} className="flex flex-col gap-3 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Subject" className="min-w-56 flex-1">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={row.subject}
                    onChange={(event) =>
                      update(index, { subject: event.target.value, classes: [] })
                    }
                  >
                    <option value="">Choose…</option>
                    {subjects.data.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Button
                variant="ghost"
                size="icon"
                className="text-danger"
                aria-label={`Remove ${subject?.name ?? "this subject"}`}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            {subject &&
              (options.length === 0 ? (
                <p className="font-sans text-body-sm text-muted">
                  No classes at this subject’s levels yet.
                </p>
              ) : (
                <fieldset>
                  <legend className="mb-2 font-sans text-label text-ink-soft">{`Classes for ${subject.name}`}</legend>
                  <ul className="flex flex-wrap gap-2">
                    {options.map((option) => {
                      const on = row.classes.includes(option.id);
                      return (
                        <li key={option.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              update(index, {
                                ...row,
                                classes: on
                                  ? row.classes.filter((id) => id !== option.id)
                                  : [...row.classes, option.id],
                              })
                            }
                            className={cn(
                              "hover-tint inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 font-sans text-label focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-success",
                              on
                                ? "border-info bg-info-soft text-info-ink"
                                : "border-field bg-surface-raised text-ink-soft",
                            )}
                          >
                            {on && <Check aria-hidden="true" className="size-4" />}
                            {option.name}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              ))}
          </div>
        );
      })}
      <div>
        <Button
          variant="ghost"
          className="text-success"
          onClick={() => onChange([...rows, { subject: "", classes: [] }])}
        >
          <Plus aria-hidden="true" /> {rows.length === 0 ? "Add a subject" : "Add another subject"}
        </Button>
      </div>
      <p className="font-sans text-caption text-muted">
        This adds lessons to the classes chosen; existing assignments elsewhere stay. Change them
        any time in Subjects.
      </p>
    </div>
  );
}

function StaffForm({ member }: { member?: StaffMember }) {
  const { can } = useSession();
  const router = useRouter();
  const add = useAddStaff();
  const update = useUpdateStaff(member?.id ?? "");
  const [today] = useState(isoToday);
  const [base] = useState(() => (member ? valuesFrom(member) : emptyStaff(today)));
  const [values, setValues] = useState(base);
  const [access, setAccess] = useState<AccessValues>({
    role: "",
    send_email: true,
    send_sms: true,
    require_two_step: false,
  });
  const baseClassTeacher = member?.class_teacher_of[0]?.id ?? "";
  const [classTeacher, setClassTeacher] = useState(baseClassTeacher);
  const [teaching, setTeaching] = useState<TeachingRow[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const departments = useDepartments(can("academic_setup"));
  const canInvite = !member && can("users", "create");
  const roles = useRoles(canInvite && can("roles"));
  const staffRoles = (roles.data ?? []).filter((role) => role.kind === "staff");
  const classes = useClassOptions();
  // Read once, so the narrowing below holds inside the Field render props.
  const departmentList = departments.data;
  const classList = classes.data;
  const canAssign = can("subjects", "edit") && can("students");
  // Class teachers sign in: offered with a role, or when editing someone who has an account.
  const showClassTeacher =
    can("students") && (member ? member.account !== null : access.role !== "");

  const set = (field: keyof StaffValues, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  async function submit() {
    const found = validateStaff(values, { invite: access.role !== "" });
    setErrors(found);
    setProblem(Object.keys(found).length > 0 ? "Check the highlighted fields." : null);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      if (member) {
        const changes = updateStaffInput(
          values,
          base,
          showClassTeacher ? classTeacher : null,
          baseClassTeacher,
          teaching,
        );
        if (Object.keys(changes).length > 0) await update.mutateAsync(changes);
        router.push(`/staff/${member.id}`);
      } else {
        const created = await add.mutateAsync(
          addStaffInput(values, access, showClassTeacher ? classTeacher : "", teaching),
        );
        router.push(`/staff/${created.id}?saved=${access.role ? "invited" : "added"}`);
      }
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields: FormErrors = {};
        for (const [key, messages] of Object.entries(failure.fieldErrors)) {
          const name = FIELD_NAMES.find((field) => key === field || key.startsWith(`${field}.`));
          if (name && messages[0]) fields[name] = messages[0];
        }
        setErrors(fields);
        setProblem(
          Object.keys(fields).length > 0
            ? "Check the highlighted fields."
            : failure.message || FALLBACK_ERROR,
        );
      } else {
        setProblem(FALLBACK_ERROR);
      }
    } finally {
      setBusy(false);
    }
  }

  const text = (
    field: keyof StaffValues,
    label: string,
    options: {
      required?: boolean;
      type?: string;
      placeholder?: string;
      hint?: string;
      autoComplete?: string;
    } = {},
  ) => (
    <Field label={label} required={options.required} error={errors[field]} hint={options.hint}>
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          autoComplete={options.autoComplete ?? "off"}
          placeholder={options.placeholder}
          value={values[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert tone="danger" role="alert" title="That didn’t save">
          {problem}
        </Alert>
      )}
      <Section
        id="personal-heading"
        title="Personal details"
        description="Basic identity and contact information."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Title">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.title}
                onChange={(event) => set("title", event.target.value)}
              >
                <option value="">None</option>
                {TITLES.map((title) => (
                  <option key={title} value={title}>
                    {title}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("first_name", "First name", { required: true })}
          {text("last_name", "Last name", { required: true })}
          <Field label="Gender" error={errors.gender}>
            {(control) => (
              <NativeSelect
                {...control}
                value={values.gender}
                onChange={(event) => set("gender", event.target.value)}
              >
                <option value="">Not given</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </NativeSelect>
            )}
          </Field>
          {text("phone", "Phone", { required: true, type: "tel" })}
          {text("email", "Email", {
            type: "email",
            hint: "Invitations go here, or by SMS without one",
          })}
          {text("ghana_card_number", "Ghana Card number", {
            placeholder: "GHA-123456789-0",
            hint: "Stored encrypted",
          })}
          {text("date_of_birth", "Date of birth", { type: "date" })}
        </div>
      </Section>

      <Section id="employment-heading" title="Employment" description="Position and contract.">
        <div className="grid gap-5 md:grid-cols-2">
          {member ? (
            <Field label="Staff ID">
              {(control) => <Input {...control} readOnly value={values.staff_id} />}
            </Field>
          ) : (
            text("staff_id", "Staff ID", {
              placeholder: "Generated automatically",
              hint: "Leave empty to number automatically",
            })
          )}
          <Field label="Staff type">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.staff_type}
                onChange={(event) => set("staff_type", event.target.value)}
              >
                <option value="teaching">Teaching</option>
                <option value="non_teaching">Non-teaching</option>
              </NativeSelect>
            )}
          </Field>
          {departmentList && (
            <Field label="Department" error={errors.department}>
              {(control) => (
                <NativeSelect
                  {...control}
                  value={values.department}
                  onChange={(event) => set("department", event.target.value)}
                >
                  <option value="">None</option>
                  {departmentList.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          {text("position", "Position", { placeholder: "e.g. Science Teacher" })}
          {text("date_joined", "Date joined", { type: "date" })}
          <Field label="Contract">
            {(control) => (
              <NativeSelect
                {...control}
                value={values.contract}
                onChange={(event) => set("contract", event.target.value)}
              >
                {CONTRACTS.map((contract) => (
                  <option key={contract.value} value={contract.value}>
                    {contract.label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {text("qualification", "Qualification", { placeholder: "e.g. B.Ed Science, UCC" })}
          {text("ssnit_number", "SSNIT number", {
            hint: "A letter and 12 digits. Stored encrypted.",
          })}
        </div>
      </Section>

      {canInvite && (
        <Section
          id="access-heading"
          title="Role & access"
          description="Choose a role to invite them to sign in, or leave it for a staff record only."
        >
          <Field
            label="System role"
            error={errors.role}
            hint="Roles and what they can do are in Settings → Roles & permissions"
          >
            {(control) => (
              <NativeSelect
                {...control}
                value={access.role}
                onChange={(event) => setAccess({ ...access, role: event.target.value })}
              >
                <option value="">No sign-in account</option>
                {staffRoles.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {access.role && (
            <div className="flex flex-col gap-3">
              <Checkbox
                checked={access.send_email}
                onChange={(event) => setAccess({ ...access, send_email: event.target.checked })}
                label="Send invitation by email"
              />
              <Checkbox
                checked={access.send_sms}
                onChange={(event) => setAccess({ ...access, send_sms: event.target.checked })}
                label="Send invitation by SMS"
              />
              <Checkbox
                checked={access.require_two_step}
                onChange={(event) =>
                  setAccess({ ...access, require_two_step: event.target.checked })
                }
                label="Require two-step verification"
              />
            </div>
          )}
        </Section>
      )}

      {(canAssign || showClassTeacher) && (
        <Section
          id="teaching-heading"
          title="Teaching assignment"
          description="Subjects and classes. You can change this in Subjects later."
        >
          {showClassTeacher && classList && (
            <Field label="Class teacher of" error={errors.class_teacher_of} className="md:w-1/2">
              {(control) => (
                <NativeSelect
                  {...control}
                  value={classTeacher}
                  onChange={(event) => setClassTeacher(event.target.value)}
                >
                  <option value="">None</option>
                  {classList.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          {errors.teaching && (
            <p role="alert" className="font-sans text-body-sm font-semibold text-danger">
              {errors.teaching}
            </p>
          )}
          {canAssign && <TeachingEditor rows={teaching} onChange={setTeaching} />}
        </Section>
      )}

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success sm:mr-auto">
          <Link href={member ? `/staff/${member.id}` : "/staff"}>Cancel</Link>
        </Button>
        <Button loading={busy} loadingText="Saving…" onClick={() => void submit()}>
          {member ? (
            <>
              <Check aria-hidden="true" /> Save changes
            </>
          ) : access.role ? (
            <>
              <Send aria-hidden="true" /> Save & send invite
            </>
          ) : (
            <>
              <Check aria-hidden="true" /> Save staff member
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/** Add staff member (05/05). */
export function NewStaffPage() {
  return (
    <>
      <PageHeader
        eyebrow="Academics / Staff / New"
        title="Add staff member"
        description="With a role, an invitation to sign in is sent when you save."
      />
      <RequiresAccess module="staff" action="create">
        <StaffForm />
      </RequiresAccess>
    </>
  );
}

function EditStaff({ id }: { id: string }) {
  const member = useStaffMember(id);
  if (member.isPending) {
    return <Skeleton className="h-96 rounded-2xl" />;
  }
  if (member.isError) {
    return (
      <Alert tone="danger" role="alert" title="We couldn’t load this staff member">
        {member.error.message}
      </Alert>
    );
  }
  return <StaffForm member={member.data} />;
}

export function EditStaffPage({ id }: { id: string }) {
  return (
    <>
      <PageHeader eyebrow="Academics / Staff / Edit" title="Edit staff member" />
      <RequiresAccess module="staff" action="edit">
        <EditStaff id={id} />
      </RequiresAccess>
    </>
  );
}
