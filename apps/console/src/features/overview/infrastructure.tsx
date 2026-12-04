import { count, when } from "@/lib/format";

import type { Overview } from "./api";

/** "Today 02:00", "Yesterday", "18 Dec". */
function backupWhen(value: string): string {
  const label = when(value);
  if (label.includes(":")) return `Today ${label}`;
  return label === "Yest." ? "Yesterday" : label;
}

function Figure({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 font-sans">
      <dt className="text-body-sm text-muted">{label}</dt>
      <dd className={warn ? "text-body font-bold text-danger" : "text-body font-bold text-ink"}>
        {value}
      </dd>
    </div>
  );
}

/** Infrastructure (02/02): databases, migrations, backups and the job queue. */
export function Infrastructure({
  data,
  jobs,
}: {
  data: Overview["infrastructure"];
  jobs: number | null;
}) {
  const failed = data.migration_failed;
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
        <Figure label="Tenant databases" value={count(data.school_databases)} />
        <Figure
          label="Migration problems"
          value={failed === 0 ? "None" : `${failed} database${failed === 1 ? "" : "s"}`}
          warn={failed > 0}
        />
        <Figure
          label="Last nightly backup"
          value={data.last_backup_at ? backupWhen(data.last_backup_at) : "Not yet"}
          warn={!data.last_backup_at}
        />
        <Figure label="Queued jobs" value={jobs === null ? "—" : count(jobs)} />
      </dl>
      <p className="mt-5 font-sans text-caption text-muted">Server backups: {data.backups}.</p>
    </>
  );
}
