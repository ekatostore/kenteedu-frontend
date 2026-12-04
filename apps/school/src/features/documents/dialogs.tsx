"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Checkbox } from "@repo/ui/checkbox";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import {
  useReviewDocument,
  useSaveFolder,
  useUpdateDocument,
  useUploadDocument,
  type Document,
  type DocumentOptions,
  type Folder,
} from "./api";
import { ACCEPT, AUDIENCES, checkFile, titleFrom } from "./documents";

export const failureText = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

type Owner = "library" | "student" | "staff";

function Choices({ items }: { items: readonly { value: string; label: string }[] }) {
  return (
    <>
      {items.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </>
  );
}

export function UploadDialog({
  onClose,
  options,
  owner,
  studentId = "",
  staffId = "",
  folderId = "",
  whose = "",
}: {
  onClose: () => void;
  options: DocumentOptions;
  owner: Owner;
  studentId?: string;
  staffId?: string;
  folderId?: string;
  /** "Efua Boateng": whose file it is, for the title. */
  whose?: string;
}) {
  const upload = useUploadDocument();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [values, setValues] = useState(() => ({
    title: "",
    category: owner === "library" ? "policy" : "other",
    student: studentId || (options.children.length === 1 ? (options.children[0]?.id ?? "") : ""),
    folder: folderId,
    audience: "staff",
    shared_with_family: false,
    expires_on: "",
    notes: "",
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const fromFamily = owner === "student" && !options.manages;
  const pickChild = fromFamily && !studentId && options.children.length > 1;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={
          whose
            ? `Add a document for ${whose}`
            : owner === "library"
              ? "Add to the library"
              : "Upload a document"
        }
        description={
          fromFamily
            ? "The school office checks it before it’s added to the record."
            : `PDF, PNG, JPEG, Word, Excel or PowerPoint, up to ${options.max_mb} MB.`
        }
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (!file) return;
            const fields: Record<string, string> = {
              owner,
              title: values.title.trim(),
              category: values.category,
              notes: values.notes.trim(),
            };
            if (owner === "library") {
              fields.audience = values.audience;
              if (values.folder) fields.folder = values.folder;
            }
            if (owner === "student") {
              fields.student = values.student;
              if (options.manages) fields.shared_with_family = String(values.shared_with_family);
            }
            if (owner === "staff") fields.staff = staffId;
            if (owner !== "library" && values.expires_on) fields.expires_on = values.expires_on;
            upload.mutate({ file, fields }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {!options.storage_on && (
              <Alert tone="warning">Document uploads aren’t set up for this school yet.</Alert>
            )}
            {upload.isError && (
              <Alert tone="danger" role="alert">
                {failureText(upload.error)}
              </Alert>
            )}
            <Field id="document-file" label="File" error={fileError ?? undefined} required>
              {(control) => (
                <Input
                  {...control}
                  type="file"
                  accept={ACCEPT}
                  required
                  onChange={(event) => {
                    const chosen = event.target.files?.[0] ?? null;
                    const problem = chosen ? checkFile(chosen, options.max_mb) : null;
                    setFileError(problem);
                    setFile(problem ? null : chosen);
                    if (chosen && !problem && !values.title) set({ title: titleFrom(chosen.name) });
                  }}
                />
              )}
            </Field>
            {pickChild && (
              <Field id="document-student" label="For">
                {(control) => (
                  <NativeSelect
                    {...control}
                    required
                    value={values.student}
                    onChange={(event) => set({ student: event.target.value })}
                  >
                    <option value="">Choose your child</option>
                    {options.children.map((child) => (
                      <option key={child.id} value={child.id}>
                        {child.full_name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="document-title" label="Title">
                {(control) => (
                  <Input
                    {...control}
                    maxLength={150}
                    value={values.title}
                    onChange={(event) => set({ title: event.target.value })}
                  />
                )}
              </Field>
              <Field id="document-category" label="Kind">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.category}
                    onChange={(event) => set({ category: event.target.value })}
                  >
                    <Choices items={options.categories[owner]} />
                  </NativeSelect>
                )}
              </Field>
              {owner === "library" && (
                <>
                  <Field id="document-folder" label="Folder" optional>
                    {(control) => (
                      <NativeSelect
                        {...control}
                        value={values.folder}
                        onChange={(event) => set({ folder: event.target.value })}
                      >
                        <option value="">No folder</option>
                        {options.folders.map((folder) => (
                          <option key={folder.id} value={folder.id}>
                            {folder.name}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                  <Field id="document-audience" label="Shared with">
                    {(control) => (
                      <NativeSelect
                        {...control}
                        value={values.audience}
                        onChange={(event) => set({ audience: event.target.value })}
                      >
                        <Choices items={AUDIENCES} />
                      </NativeSelect>
                    )}
                  </Field>
                </>
              )}
              {owner !== "library" && (
                <Field id="document-expires" label="Expires" optional>
                  {(control) => (
                    <Input
                      {...control}
                      type="date"
                      value={values.expires_on}
                      onChange={(event) => set({ expires_on: event.target.value })}
                    />
                  )}
                </Field>
              )}
            </div>
            {owner === "student" && options.manages && (
              <Checkbox
                label="Share with the family (they see it in the app)"
                checked={values.shared_with_family}
                onChange={(event) => set({ shared_with_family: event.target.checked })}
              />
            )}
            <Field id="document-notes" label="Notes" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={300}
                  value={values.notes}
                  onChange={(event) => set({ notes: event.target.value })}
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
              disabled={!file || !options.storage_on || (owner === "student" && !values.student)}
              loading={upload.isPending}
              loadingText="Uploading…"
            >
              Upload
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditDialog({
  onClose,
  options,
  document,
}: {
  onClose: () => void;
  options: DocumentOptions;
  document: Document;
}) {
  const save = useUpdateDocument();
  const [values, setValues] = useState(() => ({
    title: document.title,
    category: document.category,
    folder: document.folder?.id ?? "",
    audience: document.audience,
    shared_with_family: document.shared_with_family,
    expires_on: document.expires_on ?? "",
    notes: document.notes,
  }));
  const set = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const owner = document.owner;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Change document" description={document.filename}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            const body: Record<string, unknown> = {
              title: values.title.trim(),
              category: values.category,
              notes: values.notes.trim(),
            };
            if (owner === "library") {
              body.folder = values.folder || null;
              body.audience = values.audience;
            } else {
              body.expires_on = values.expires_on || null;
            }
            if (owner === "student" && options.manages) {
              body.shared_with_family = values.shared_with_family;
            }
            save.mutate({ id: document.id, body }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="edit-title" label="Title" required>
                {(control) => (
                  <Input
                    {...control}
                    required
                    maxLength={150}
                    value={values.title}
                    onChange={(event) => set({ title: event.target.value })}
                  />
                )}
              </Field>
              <Field id="edit-category" label="Kind">
                {(control) => (
                  <NativeSelect
                    {...control}
                    value={values.category}
                    onChange={(event) => set({ category: event.target.value })}
                  >
                    <Choices items={options.categories[owner]} />
                  </NativeSelect>
                )}
              </Field>
              {owner === "library" ? (
                <>
                  <Field id="edit-folder" label="Folder" optional>
                    {(control) => (
                      <NativeSelect
                        {...control}
                        value={values.folder}
                        onChange={(event) => set({ folder: event.target.value })}
                      >
                        <option value="">No folder</option>
                        {options.folders.map((folder) => (
                          <option key={folder.id} value={folder.id}>
                            {folder.name}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  </Field>
                  <Field id="edit-audience" label="Shared with">
                    {(control) => (
                      <NativeSelect
                        {...control}
                        value={values.audience}
                        onChange={(event) => set({ audience: event.target.value })}
                      >
                        <Choices items={AUDIENCES} />
                      </NativeSelect>
                    )}
                  </Field>
                </>
              ) : (
                <Field id="edit-expires" label="Expires" optional>
                  {(control) => (
                    <Input
                      {...control}
                      type="date"
                      value={values.expires_on}
                      onChange={(event) => set({ expires_on: event.target.value })}
                    />
                  )}
                </Field>
              )}
            </div>
            {owner === "student" && options.manages && (
              <Checkbox
                label="Share with the family"
                checked={values.shared_with_family}
                onChange={(event) => set({ shared_with_family: event.target.checked })}
              />
            )}
            <Field id="edit-notes" label="Notes" optional>
              {(control) => (
                <Input
                  {...control}
                  maxLength={300}
                  value={values.notes}
                  onChange={(event) => set({ notes: event.target.value })}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RejectDialog({ onClose, document }: { onClose: () => void; document: Document }) {
  const review = useReviewDocument();
  const [note, setNote] = useState("");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title="Don’t accept this document"
        description={`${document.uploaded_by || "The parent"} is told, with your note.`}
      >
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            review.mutate(
              { id: document.id, decision: "reject", note: note.trim() },
              { onSuccess: onClose },
            );
          }}
        >
          <DialogBody>
            {review.isError && (
              <Alert tone="danger" role="alert">
                {failureText(review.error)}
              </Alert>
            )}
            <Field
              id="reject-note"
              label="Why"
              hint="For example: the photo is too blurred to read."
            >
              {(control) => (
                <Input
                  {...control}
                  maxLength={200}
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
            <Button type="submit" variant="danger" loading={review.isPending} loadingText="Saving…">
              Don’t accept
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FolderDialog({ onClose, folder }: { onClose: () => void; folder?: Folder }) {
  const save = useSaveFolder();
  const [name, setName] = useState(folder?.name ?? "");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={folder ? "Rename folder" : "New folder"} size="sm">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate({ id: folder?.id, name: name.trim() }, { onSuccess: onClose });
          }}
        >
          <DialogBody>
            {save.isError && (
              <Alert tone="danger" role="alert">
                {failureText(save.error)}
              </Alert>
            )}
            <Field id="folder-name" label="Name" required>
              {(control) => (
                <Input
                  {...control}
                  required
                  maxLength={80}
                  placeholder="Policies"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending} loadingText="Saving…">
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
