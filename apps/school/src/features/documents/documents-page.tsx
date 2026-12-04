"use client";

import { Alert } from "@repo/ui/alert";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/cn";
import { FilterChips } from "@repo/ui/filter-chips";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Skeleton } from "@repo/ui/skeleton";
import { StatCard } from "@repo/ui/stat-card";
import { FolderPlus, Search, Upload } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth/session";
import { RequiresAccess } from "@/features/shell/status-pages";

import { useDeleteFolder, useDocumentOptions, type DocumentOptions, type Folder } from "./api";
import { FolderDialog, UploadDialog, failureText } from "./dialogs";
import { DocumentList } from "./document-list";

type Tab = "library" | "review" | "expiring" | "mine" | "family";

const card = "rounded-2xl border border-line bg-surface-raised p-5";

function useQueryState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const change = useCallback(
    (next: Record<string, string>) => {
      const query = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) query.set(key, value);
        else query.delete(key);
      }
      const text = query.toString();
      router.replace(`${pathname}${text ? `?${text}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );
  return { params, change };
}

function SearchBox({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const [typed, setTyped] = useState(value);
  return (
    <form
      role="search"
      className="relative min-w-60 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(typed.trim());
      }}
    >
      <label htmlFor="documents-q" className="sr-only">
        Title, file name or person
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
      />
      <Input
        id="documents-q"
        type="search"
        className="ps-11"
        placeholder="Title, file name or person"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => onSearch(typed.trim())}
      />
    </form>
  );
}

function Library({ options }: { options: DocumentOptions }) {
  const { params, change } = useQueryState();
  const folder = params.get("folder") ?? "";
  const query = {
    show: "library",
    folder: folder || undefined,
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
  };
  const [dialog, setDialog] = useState<"" | "upload" | "folder" | "rename">("");
  const removeFolder = useDeleteFolder();
  const current: Folder | undefined = options.folders.find((item) => item.id === folder);
  const chips = [
    { value: "", label: "Everything" },
    ...options.folders.map((item) => ({ value: item.id, label: item.name })),
    ...(options.manages && options.folders.length ? [{ value: "none", label: "No folder" }] : []),
  ];
  return (
    <section aria-label="Library" className={card}>
      <div className="flex flex-wrap items-end gap-4">
        <SearchBox value={query.q ?? ""} onSearch={(q) => change({ q, page: "" })} />
        {options.manages && (
          <span className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDialog("folder")}>
              <FolderPlus aria-hidden="true" /> New folder
            </Button>
            <Button onClick={() => setDialog("upload")}>
              <Upload aria-hidden="true" /> Add to the library
            </Button>
          </span>
        )}
      </div>
      {chips.length > 1 && (
        <FilterChips
          label="Folder"
          className="mt-4"
          chips={chips}
          value={folder}
          onChange={(value) => change({ folder: value, page: "" })}
        />
      )}
      {options.manages && current && (
        <div className="mt-3 flex flex-wrap items-center gap-2 font-sans text-body-sm text-ink-soft">
          <span>{`${current.documents} document${current.documents === 1 ? "" : "s"} in ${current.name}`}</span>
          <Button size="sm" variant="ghost" onClick={() => setDialog("rename")}>
            Rename
          </Button>
          {current.documents === 0 && (
            <Button
              size="sm"
              variant="ghost"
              loading={removeFolder.isPending}
              onClick={() =>
                removeFolder.mutate(current.id, { onSuccess: () => change({ folder: "" }) })
              }
            >
              Delete folder
            </Button>
          )}
        </div>
      )}
      {removeFolder.isError && (
        <Alert tone="danger" role="alert" className="mt-3">
          {failureText(removeFolder.error)}
        </Alert>
      )}
      <div className="mt-5">
        <DocumentList
          query={query}
          options={options}
          empty={query.q ? "No documents match." : "Nothing in the library here yet."}
          onPage={(next) => change({ page: String(next) })}
        />
      </div>
      {dialog === "upload" && (
        <UploadDialog
          options={options}
          owner="library"
          folderId={folder === "none" ? "" : folder}
          onClose={() => setDialog("")}
        />
      )}
      {dialog === "folder" && <FolderDialog onClose={() => setDialog("")} />}
      {dialog === "rename" && current && (
        <FolderDialog folder={current} onClose={() => setDialog("")} />
      )}
    </section>
  );
}

function Simple({
  options,
  show,
  empty,
  label,
}: {
  options: DocumentOptions;
  show: string;
  empty: string;
  label: string;
}) {
  const { params, change } = useQueryState();
  const query = { show, page: params.get("page") ?? undefined };
  return (
    <section aria-label={label} className={card}>
      <DocumentList
        query={query}
        options={options}
        empty={empty}
        onPage={(next) => change({ page: String(next) })}
      />
    </section>
  );
}

function Family({ options, parent }: { options: DocumentOptions; parent: boolean }) {
  const { params, change } = useQueryState();
  const student = params.get("student") ?? "";
  const [uploading, setUploading] = useState(false);
  const query = {
    show: "student",
    student: student || undefined,
    page: params.get("page") ?? undefined,
  };
  return (
    <section aria-label={parent ? "Your children’s documents" : "Your documents"} className={card}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {options.children.length > 1 ? (
          <NativeSelect
            aria-label="Child"
            className="w-auto min-w-44"
            value={student}
            onChange={(event) => change({ student: event.target.value, page: "" })}
          >
            <option value="">All your children</option>
            {options.children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.full_name}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <span />
        )}
        {options.parent_upload && (
          <Button onClick={() => setUploading(true)}>
            <Upload aria-hidden="true" /> Upload a document
          </Button>
        )}
      </div>
      {options.parent_upload && (
        <p className="mt-3 font-sans text-body-sm text-ink-soft">
          A birth certificate, a previous school’s report or a medical form, say. The school office
          checks each one; you’re told when it’s accepted.
        </p>
      )}
      <div className="mt-5">
        <DocumentList
          query={query}
          options={options}
          empty="No documents yet."
          onPage={(next) => change({ page: String(next) })}
        />
      </div>
      {uploading && (
        <UploadDialog
          options={options}
          owner="student"
          studentId={student}
          onClose={() => setUploading(false)}
        />
      )}
    </section>
  );
}

function Documents() {
  const { account } = useSession();
  const { params, change } = useQueryState();
  const options = useDocumentOptions();
  const data = options.data;
  const parent = account.role.kind === "parent";
  const tabs: { key: Tab; label: string }[] = [];
  if (data?.family) tabs.push({ key: "family", label: parent ? "Your children’s" : "Yours" });
  tabs.push({ key: "library", label: "Library" });
  if (data?.manages)
    tabs.push({
      key: "review",
      label: `To review${data.summary?.waiting ? ` (${data.summary.waiting})` : ""}`,
    });
  if (data?.manages || data?.keeps_staff_files) tabs.push({ key: "expiring", label: "Expiring" });
  if (data?.my_staff) tabs.push({ key: "mine", label: "Your files" });
  const asked = params.get("tab");
  const tab = tabs.find((item) => item.key === asked)?.key ?? tabs[0]?.key ?? "library";
  const summary = data?.summary;
  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Documents"
        description={
          data?.manages
            ? "The school library, files parents send in, and what’s about to expire."
            : data?.family
              ? "Documents the school shares with you, and files you send the office."
              : "The school library and your own files."
        }
      />
      {options.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : options.isError ? (
        <Alert tone="danger" role="alert">
          {options.error.message}
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          {!options.data.storage_on && options.data.manages && (
            <Alert tone="warning">
              Uploads aren’t set up yet: KenteEdu needs to connect the document storage for this
              school.
            </Alert>
          )}
          {summary && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="In the library" value={String(summary.library)} bar="green" />
              <StatCard
                label="To review"
                value={String(summary.waiting)}
                bar={summary.waiting > 0 ? "gold" : "ink"}
              />
              <StatCard
                label="Expiring in 30 days"
                value={String(summary.expiring)}
                bar={summary.expiring > 0 ? "gold" : "ink"}
              />
              <StatCard
                label="Expired"
                value={String(summary.expired)}
                bar={summary.expired > 0 ? "red" : "ink"}
              />
            </div>
          )}
          {tabs.length > 1 && (
            <nav aria-label="Documents" className="tab-strip">
              <ul className="flex min-w-max gap-2">
                {tabs.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      aria-current={item.key === tab ? "page" : undefined}
                      onClick={() =>
                        change({
                          tab: item.key === tabs[0]?.key ? "" : item.key,
                          q: "",
                          page: "",
                          folder: "",
                          student: "",
                        })
                      }
                      className={cn(
                        "inline-flex min-h-12 items-center border-b-2 px-3 font-sans text-body-sm",
                        item.key === tab
                          ? "border-accent font-bold text-ink"
                          : "border-transparent text-muted hover:text-ink",
                      )}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {tab === "library" && <Library key="library" options={options.data} />}
          {tab === "review" && (
            <Simple
              options={options.data}
              show="review"
              label="To review"
              empty="Nothing waiting: parents’ uploads appear here."
            />
          )}
          {tab === "expiring" && (
            <Simple
              options={options.data}
              show="expiring"
              label="Expiring"
              empty="Nothing expires in the next 30 days."
            />
          )}
          {tab === "mine" && (
            <Simple
              options={options.data}
              show="mine"
              label="Your files"
              empty="The school hasn’t added any of your files yet."
            />
          )}
          {tab === "family" && <Family options={options.data} parent={parent} />}
        </div>
      )}
    </>
  );
}

/** Documents (/documents): the library for everyone; the office also reviews parents'
 * uploads and watches expiry; staff see their own files; families their children's. */
export function DocumentsPage() {
  return (
    <RequiresAccess module="documents">
      <Documents />
    </RequiresAccess>
  );
}
