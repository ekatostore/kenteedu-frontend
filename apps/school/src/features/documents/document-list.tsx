"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { useConfirm } from "@repo/ui/confirm";
import { Download, FileText, Upload } from "lucide-react";
import { useState } from "react";

import { isoDay } from "@/features/transport/transport";
import { dayMonth } from "@/lib/format";

import {
  downloadUrl,
  useDeleteDocument,
  useDocumentOptions,
  useDocuments,
  useReviewDocument,
  type Document,
  type DocumentOptions,
} from "./api";
import { EditDialog, RejectDialog, UploadDialog, failureText } from "./dialogs";
import { expiryBadge, sizeText } from "./documents";

const td = "px-3 py-3 align-top font-sans text-body-sm text-ink";
const th = "px-3 py-3 text-left font-sans text-caption font-bold text-muted uppercase";

const day = (value: string) => `${dayMonth(value.slice(0, 10))} ${value.slice(0, 4)}`;

/** Documents with what this person can do to each: download, open, change, delete, review. */
export function DocumentTable({
  documents,
  options,
  show = "where",
}: {
  documents: Document[];
  options: DocumentOptions;
  /** The second column: where the file is (folder or whose), or nothing. */
  show?: "where" | "none";
}) {
  const confirm = useConfirm();
  const remove = useDeleteDocument();
  const review = useReviewDocument();
  const [editing, setEditing] = useState<Document | null>(null);
  const [rejecting, setRejecting] = useState<Document | null>(null);
  const [today] = useState(() => isoDay(new Date()));
  const failure = remove.error ?? review.error;
  return (
    <>
      {failure && (
        <Alert tone="danger" role="alert" className="mb-4">
          {failureText(failure)}
        </Alert>
      )}
      <div className="relative -mx-3 overflow-x-auto">
        <table className="w-full min-w-[42rem]">
          <caption className="sr-only">Documents</caption>
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Document</th>
              {show === "where" && <th className={th}>Where</th>}
              <th className={th}>Added</th>
              <th className={th}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => {
              const expiry = expiryBadge(document.expires_on, today);
              const viewable =
                document.content_type === "application/pdf" ||
                document.content_type.startsWith("image/");
              const where =
                document.student?.name ??
                document.staff?.name ??
                (document.folder ? document.folder.name : "Library");
              return (
                <tr key={document.id} className="border-b border-line last:border-0">
                  <td className={td}>
                    <span className="flex items-start gap-2">
                      <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                      <span className="min-w-0">
                        <a
                          href={downloadUrl(document.id, viewable)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold underline-offset-2 hover:underline"
                        >
                          {document.title}
                        </a>
                        <span className="block text-ink-soft">
                          {[
                            document.category_label,
                            document.owner === "library" ? document.audience_label : "",
                            sizeText(document.size),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          {document.status === "waiting" && <Badge tone="warning">To review</Badge>}
                          {document.status === "rejected" && (
                            <Badge tone="danger">Not accepted</Badge>
                          )}
                          {document.owner === "student" &&
                            document.shared_with_family &&
                            options.manages && <Badge tone="info">Shared with family</Badge>}
                          {expiry && <Badge tone={expiry.tone}>{expiry.label}</Badge>}
                        </span>
                        {document.review_note && (
                          <span className="block text-ink-soft">{`“${document.review_note}”`}</span>
                        )}
                        {document.notes && (
                          <span className="block text-ink-soft">{document.notes}</span>
                        )}
                      </span>
                    </span>
                  </td>
                  {show === "where" && <td className={td}>{where}</td>}
                  <td className={td}>
                    {day(document.uploaded_at)}
                    {document.uploaded_by && (
                      <span className="block text-ink-soft">{document.uploaded_by}</span>
                    )}
                  </td>
                  <td className={cn(td, "text-right")}>
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      {options.manages && document.status === "waiting" && (
                        <>
                          <Button
                            size="sm"
                            loading={review.isPending && review.variables?.id === document.id}
                            onClick={() =>
                              review.mutate({ id: document.id, decision: "accept", note: "" })
                            }
                          >
                            Accept
                            <span className="sr-only">{` ${document.title}`}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRejecting(document)}
                          >
                            Don’t accept
                            <span className="sr-only">{` ${document.title}`}</span>
                          </Button>
                        </>
                      )}
                      <Button asChild size="sm" variant="ghost">
                        <a href={downloadUrl(document.id)}>
                          <Download aria-hidden="true" />
                          <span className="sr-only">{`Download ${document.title}`}</span>
                        </a>
                      </Button>
                      {document.can_change && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(document)}>
                            Change
                            <span className="sr-only">{` ${document.title}`}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={remove.isPending && remove.variables === document.id}
                            onClick={async () => {
                              if (
                                await confirm({
                                  title: `Delete ${document.title}?`,
                                  confirmLabel: "Delete",
                                })
                              )
                                remove.mutate(document.id);
                            }}
                          >
                            Delete
                            <span className="sr-only">{` ${document.title}`}</span>
                          </Button>
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editing && (
        <EditDialog document={editing} options={options} onClose={() => setEditing(null)} />
      )}
      {rejecting && <RejectDialog document={rejecting} onClose={() => setRejecting(null)} />}
    </>
  );
}

/** A list of documents from the API, with paging. */
export function DocumentList({
  query,
  options,
  empty,
  show,
  onPage,
}: {
  query: Record<string, string | undefined>;
  options: DocumentOptions;
  empty: string;
  show?: "where" | "none";
  onPage?: (page: number) => void;
}) {
  const documents = useDocuments(query);
  if (documents.isPending) return <Skeleton className="h-40 rounded-xl" />;
  if (documents.isError) {
    return (
      <Alert tone="danger" role="alert">
        {documents.error.message}
      </Alert>
    );
  }
  if (documents.data.results.length === 0) {
    return <p className="py-8 text-center font-sans text-body-sm text-muted">{empty}</p>;
  }
  return (
    <>
      <DocumentTable documents={documents.data.results} options={options} show={show} />
      {onPage && documents.data.total_pages > 1 && (
        <Pagination
          className="mt-4"
          page={documents.data.page}
          pageSize={documents.data.page_size}
          count={documents.data.count}
          totalPages={documents.data.total_pages}
          noun="documents"
          onPageChange={onPage}
        />
      )}
    </>
  );
}

/** The Documents tab on a student's or a staff member's profile. */
export function ProfileDocuments({
  owner,
  id,
  name,
}: {
  owner: "student" | "staff";
  id: string;
  name: string;
}) {
  const options = useDocumentOptions();
  const [uploading, setUploading] = useState(false);
  const data = options.data;
  const canUpload =
    data !== undefined &&
    (owner === "staff" ? data.can_upload_staff : data.manages || data.parent_upload);
  return (
    <section
      aria-label="Documents"
      className="rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title text-ink">Documents</h2>
        {canUpload && (
          <Button size="sm" variant="outline" onClick={() => setUploading(true)}>
            <Upload aria-hidden="true" /> Upload
          </Button>
        )}
      </div>
      <div className="mt-4">
        {options.isPending ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : options.isError ? (
          <Alert tone="danger" role="alert">
            {options.error.message}
          </Alert>
        ) : (
          <DocumentList
            query={
              owner === "student" ? { show: "student", student: id } : { show: "staff", staff: id }
            }
            options={options.data}
            show="none"
            empty={`No documents for ${name} yet.`}
          />
        )}
      </div>
      {uploading && data && (
        <UploadDialog
          options={data}
          owner={owner}
          studentId={owner === "student" ? id : ""}
          staffId={owner === "staff" ? id : ""}
          whose={name}
          onClose={() => setUploading(false)}
        />
      )}
    </section>
  );
}
