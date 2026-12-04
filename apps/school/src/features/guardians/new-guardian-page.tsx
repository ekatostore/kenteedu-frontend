"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { PageHeader } from "@repo/ui/page-header";
import { Check, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/features/auth/session";
import { Section } from "@/features/profile/security-cards";
import { RequiresAccess } from "@/features/shell/status-pages";
import { FALLBACK_ERROR } from "@/lib/api";

import { useAddGuardian } from "./api";
import { GuardianDetailsFields, LinkOptionsFields } from "./guardian-dialogs";
import {
  addGuardianInput,
  emptyGuardianValues,
  validateGuardian,
  type FormErrors,
  type LinkOptions,
} from "./guardian-form";
import { StudentPicker, type PickedStudent } from "./student-picker";

function AddGuardianForm() {
  const { can } = useSession();
  const router = useRouter();
  const add = useAddGuardian();
  const [values, setValues] = useState(emptyGuardianValues);
  const [students, setStudents] = useState<PickedStudent[]>([]);
  const [options, setOptions] = useState<LinkOptions>({
    relationship: "Guardian",
    is_primary: false,
    can_pick_up: true,
    receives_invoices: true,
  });
  const canInvite = can("guardians", "edit");
  const [invite, setInvite] = useState(canInvite);
  const [errors, setErrors] = useState<FormErrors>({});
  const [problem, setProblem] = useState<string | null>(null);

  async function submit() {
    const found = validateGuardian(values);
    if (students.length === 0) found.students = "Choose at least one student.";
    setErrors(found);
    setProblem(Object.keys(found).length > 0 ? "Check the highlighted fields." : null);
    if (Object.keys(found).length > 0) return;
    try {
      const saved = await add.mutateAsync(
        addGuardianInput(
          values,
          students.map((student) => student.id),
          options,
          canInvite && invite,
        ),
      );
      router.push(`/guardians?q=${encodeURIComponent(saved.full_name)}`);
    } catch (failure) {
      if (failure instanceof ApiError) {
        const fields: FormErrors = {};
        for (const [key, messages] of Object.entries(failure.fieldErrors)) {
          const name = key.replace(/^new\./, "").split(".")[0] ?? key;
          if (messages[0]) fields[name] = messages[0];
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
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <Alert tone="danger" role="alert" title="That didn’t save">
          {problem}
        </Alert>
      )}
      <Section
        id="guardian-heading"
        title="Guardian details"
        description="If this phone number is already on file, that guardian is linked instead of a new one being made."
      >
        <GuardianDetailsFields
          idPrefix="new-guardian"
          values={values}
          errors={errors}
          onChange={setValues}
        />
      </Section>

      <Section
        id="children-heading"
        title="Children"
        description="Link them to every child they’re responsible for here. The options below apply to each."
      >
        <div className="flex flex-col gap-6">
          <StudentPicker
            idPrefix="new-guardian-students"
            label="Find a student"
            picked={students}
            error={errors.students}
            onChange={(picked) => {
              setStudents(picked);
              if (picked.length > 0) {
                setErrors((current) => {
                  const next = { ...current };
                  delete next.students;
                  return next;
                });
              }
            }}
          />
          <LinkOptionsFields idPrefix="new-guardian" options={options} onChange={setOptions} />
        </div>
      </Section>

      {canInvite && (
        <Section
          id="portal-heading"
          title="Parent portal"
          description="Parents see attendance, results and fees, and get school messages."
        >
          <Checkbox
            checked={invite}
            onChange={(event) => setInvite(event.target.checked)}
            label="Invite to the parent portal"
            description="Sent by SMS, and by email when there’s an address."
          />
        </Section>
      )}

      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 shadow-md sm:flex-row sm:items-center sm:justify-end">
        <Button asChild variant="ghost" className="text-success sm:mr-auto">
          <Link href="/guardians">Cancel</Link>
        </Button>
        <Button loading={add.isPending} loadingText="Saving…" onClick={() => void submit()}>
          {canInvite && invite ? (
            <>
              <Send aria-hidden="true" /> Save & send invite
            </>
          ) : (
            <>
              <Check aria-hidden="true" /> Save guardian
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/** Add parent / guardian (05/11). */
export function NewGuardianPage() {
  return (
    <>
      <PageHeader
        eyebrow="Students / Parents & guardians / New"
        title="Add parent or guardian"
        description="For a guardian who wasn’t added when their child was enrolled."
      />
      <RequiresAccess module="guardians" action="create">
        <AddGuardianForm />
      </RequiresAccess>
    </>
  );
}
