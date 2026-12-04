"use client";

import { Alert } from "@repo/ui/alert";
import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card } from "@repo/ui/card";
import { Input } from "@repo/ui/input";
import { NativeSelect } from "@repo/ui/native-select";
import { PageHeader } from "@repo/ui/page-header";
import { Pagination } from "@repo/ui/pagination";
import { Skeleton } from "@repo/ui/skeleton";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { RequiresPermission } from "@/components/requires-permission";
import { useSession } from "@/features/auth/session";
import { count } from "@/lib/format";
import { useSearchBox } from "@/lib/use-search-box";

import { PAGE_SIZE, useSchools, type SchoolFilters, type SchoolItem } from "./api";
import { schoolFiltersFrom, schoolSearch } from "./filters";
import { SchoolMark } from "./school-mark";
import { DATABASE_TONES, planBadge, REGIONS, SCHOOL_TONES, STATUS_FILTERS } from "./statuses";

export function schoolPath(id: string): string {
  return `/schools/${id}`;
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="font-sans text-label text-muted">
        {label}
      </label>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        wrapperClassName="w-44"
      >
        {children}
      </NativeSelect>
    </div>
  );
}

const th = "px-3 py-3 font-bold";
const td = "px-3 py-4 align-middle";

function SchoolsTable({ rows }: { rows: SchoolItem[] }) {
  return (
    <div className="relative -mx-3 overflow-x-auto">
      <table className="w-full min-w-[52rem] border-collapse text-left font-sans">
        <caption className="sr-only">Schools on the platform</caption>
        <thead>
          <tr className="border-b border-line text-micro tracking-[0.08em] text-muted uppercase">
            <th scope="col" className={th}>
              School
            </th>
            <th scope="col" className={th}>
              Plan
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              Database
            </th>
            <th scope="col" className={th}>
              Renews
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((school) => {
            const plan = planBadge(school.plan);
            return (
              <tr key={school.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <div className="flex items-center gap-3">
                    <SchoolMark name={school.name} />
                    <div className="min-w-0">
                      <Link
                        href={schoolPath(school.id)}
                        className="text-body-sm font-bold text-ink underline-offset-2 hover:underline"
                      >
                        {school.name}
                      </Link>
                      <p className="text-caption text-muted">{school.address}</p>
                    </div>
                  </div>
                </td>
                <td className={td}>
                  {plan ? <Badge tone={plan.tone}>{plan.label}</Badge> : <span>—</span>}
                </td>
                <td className={td}>
                  <Badge tone={SCHOOL_TONES[school.status]}>{school.status_label}</Badge>
                </td>
                <td className={td}>
                  <Badge tone={DATABASE_TONES[school.database_status]}>
                    {school.database_status_label}
                  </Badge>
                </td>
                <td className={`${td} text-body-sm whitespace-nowrap text-ink`}>
                  {school.renews ?? "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SchoolsList() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can } = useSession();
  const filters = schoolFiltersFrom(new URLSearchParams(params.toString()));
  const schools = useSchools(filters);

  const update = (change: Partial<SchoolFilters>) => {
    const next = { ...filters, page: 1, ...change };
    router.replace(`${pathname}${schoolSearch(next)}`, { scroll: false });
  };
  const [q, setQ] = useSearchBox(filters.q, (value) => update({ q: value }));
  const total = schools.data?.counts.all;
  const filtered =
    filters.q !== "" || filters.status !== "" || filters.plan !== "" || filters.region !== "";

  return (
    <>
      <PageHeader
        eyebrow="Tenants / Schools"
        title="Schools"
        description={
          total === undefined
            ? "Each school has its own database"
            : `${count(total)} ${total === 1 ? "tenant" : "tenants"} · each school has its own database`
        }
        actions={
          can("schools.manage") && (
            <Button asChild>
              <Link href="/schools/new">
                <Plus aria-hidden="true" /> Create school
              </Link>
            </Button>
          )
        }
      />

      <Card className="flex flex-col gap-5" aria-label="Schools">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="school-search" className="sr-only">
              Search school or subdomain
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="school-search"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search school or subdomain"
              className="pl-10"
            />
          </div>
          <FilterSelect
            id="school-plan"
            label="Plan"
            value={filters.plan}
            onChange={(plan) => update({ plan })}
          >
            <option value="">All plans</option>
            <option value="term">Term</option>
            <option value="yearly">Yearly</option>
          </FilterSelect>
          <FilterSelect
            id="school-status"
            label="Status"
            value={filters.status}
            onChange={(status) => update({ status })}
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
                {option.value && schools.data?.counts[option.value] !== undefined
                  ? ` (${schools.data.counts[option.value]})`
                  : ""}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            id="school-region"
            label="Region"
            value={filters.region}
            onChange={(region) => update({ region })}
          >
            <option value="">All</option>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </FilterSelect>
        </div>

        {schools.isPending && (
          <div role="status" aria-label="Loading schools" className="flex flex-col gap-3">
            {[0, 1, 2, 3, 4].map((key) => (
              <Skeleton key={key} className="h-14 rounded-lg" />
            ))}
          </div>
        )}

        {schools.isError && (
          <div className="flex flex-col items-start gap-4">
            <Alert tone="danger" role="alert" title="We couldn’t load the schools">
              {schools.error.message}
            </Alert>
            <Button variant="outline" onClick={() => void schools.refetch()}>
              Try again
            </Button>
          </div>
        )}

        {schools.data &&
          (schools.data.results.length > 0 ? (
            <div aria-busy={schools.isPlaceholderData || undefined}>
              <SchoolsTable rows={schools.data.results} />
            </div>
          ) : (
            <p className="py-8 text-center font-sans text-body-sm text-muted">
              {filtered ? "No schools match these filters." : "No schools yet."}
            </p>
          ))}

        {schools.data && schools.data.count > 0 && (
          <Pagination
            page={schools.data.page}
            pageSize={schools.data.page_size || PAGE_SIZE}
            count={schools.data.count}
            totalPages={schools.data.total_pages}
            noun={schools.data.count === 1 ? "school" : "schools"}
            onPageChange={(page) => update({ page })}
          />
        )}
      </Card>
    </>
  );
}

/** Screen 02/03: every school (tenant) on the platform. */
export function SchoolsPage() {
  return (
    <RequiresPermission permission="schools.view" title="Schools">
      <SchoolsList />
    </RequiresPermission>
  );
}
