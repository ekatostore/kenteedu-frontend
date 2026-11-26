"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioCard } from "@/components/ui/radio-card";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

export function SpecimenControls() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-6">
        <Field label="School name" required hint="As it appears on your letterhead.">
          {(control) => <Input {...control} placeholder="e.g. Accra Grace Academy" />}
        </Field>
        <Field label="Email" required error="Enter an email address like name@school.edu.gh">
          {(control) => <Input {...control} type="email" defaultValue="k.asiedu@" />}
        </Field>
        <Field label="Region" required>
          {(control) => (
            <NativeSelect {...control} defaultValue="">
              <option value="" disabled>
                Choose a region
              </option>
              <option>Greater Accra</option>
              <option>Ashanti</option>
              <option>Volta</option>
            </NativeSelect>
          )}
        </Field>
        <Field label="School website" optional>
          {(control) => <Input {...control} type="url" inputMode="url" placeholder="https://" />}
        </Field>
        <Field label="Anything else we should know?" optional>
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              placeholder="e.g. we want to start with fees and report cards first"
            />
          )}
        </Field>
      </div>

      <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface-raised p-6">
        <FieldSet legend="Which plan are you interested in?" required>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <RadioCard
              name="plan"
              value="term"
              title="Term plan"
              description="GH₵ 25 / student / term"
            />
            <RadioCard
              name="plan"
              value="yearly"
              title="Yearly plan"
              description="GH₵ 65 / student / year"
              defaultChecked
            />
            <RadioCard
              name="plan"
              value="unsure"
              title="Not sure yet"
              description="Help me choose"
            />
          </div>
        </FieldSet>

        <FieldSet legend="Optional modules you’re interested in" error="Choose at least one module">
          <div className="grid gap-3 sm:grid-cols-2">
            <Checkbox label="Fees & payments" defaultChecked />
            <Checkbox label="Transport" />
            <Checkbox label="Library" />
            <Checkbox label="Hostel / boarding" description="For boarding schools" />
          </div>
        </FieldSet>

        <Checkbox label="You can contact me on WhatsApp at this number" defaultChecked />

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="self-start">
              Open sheet
            </Button>
          </SheetTrigger>
          <SheetContent closeLabel="Close menu" className="gap-4 p-6 pt-20">
            <SheetTitle className="text-display-md">Menu</SheetTitle>
            <SheetDescription className="text-on-dark">
              Focus is trapped here. Press Escape to close.
            </SheetDescription>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
