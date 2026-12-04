"use client";

import { ApiError } from "@repo/api";
import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from "@repo/ui/dialog";
import { Field } from "@repo/ui/field";
import { Textarea } from "@repo/ui/textarea";
import { useState } from "react";

import { FALLBACK_ERROR } from "@/lib/api";

import { useSendBack } from "./api";

const message = (failure: unknown) =>
  failure instanceof ApiError ? failure.message || FALLBACK_ERROR : FALLBACK_ERROR;

/** "Send back for changes" with a note to the teacher (06/07, 06/16). */
export function SendBackDialog({
  sheet,
  title,
  onOpenChange,
  onDone,
}: {
  sheet: string | null;
  title: string;
  onOpenChange: (open: boolean) => void;
  onDone: (text: string) => void;
}) {
  const sendBack = useSendBack();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();
  return (
    <Dialog
      open={sheet !== null}
      onOpenChange={(open) => {
        if (!open) {
          sendBack.reset();
          setNote("");
          setError(undefined);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent
        title="Send back for changes"
        description={`${title}. The teacher sees your note on their gradebook and can edit the scores again.`}
      >
        <form
          id="send-back-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!note.trim()) {
              setError("Tell the teacher what to change.");
              return;
            }
            if (!sheet) return;
            sendBack.mutate(
              { sheet, note: note.trim() },
              {
                onSuccess: () => {
                  onDone(`${title} is sent back to the teacher.`);
                  onOpenChange(false);
                  setNote("");
                },
              },
            );
          }}
        >
          <DialogBody>
            {sendBack.isError && (
              <Alert tone="danger" role="alert">
                {message(sendBack.error)}
              </Alert>
            )}
            <Field
              id="send-back-note"
              label="Note to the teacher"
              required
              error={error}
              hint="Up to 500 characters."
            >
              {(props) => (
                <Textarea
                  {...props}
                  rows={4}
                  maxLength={500}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value);
                    setError(undefined);
                  }}
                />
              )}
            </Field>
          </DialogBody>
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            type="submit"
            form="send-back-form"
            variant="danger"
            loading={sendBack.isPending}
            loadingText="Sending back…"
          >
            Send back
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
