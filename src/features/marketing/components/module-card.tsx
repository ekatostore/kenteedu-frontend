import { Blocks } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ProductModule } from "@/config/modules";
import { cn } from "@/lib/utils";

import { moduleIcons } from "../content/module-icons";

/** A module with its icon and description. `id` makes each card linkable: /modules#fees. */
export function ModuleCard({ module }: { module: ProductModule }) {
  const Icon = moduleIcons[module.id] ?? Blocks;
  const optional = module.kind === "optional";

  return (
    <li
      id={module.id}
      className="flex scroll-mt-28 flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-xl",
            optional ? "bg-accent-soft text-accent-ink" : "bg-brand text-accent",
          )}
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
        {optional && <Badge tone="warning">Optional</Badge>}
      </div>
      <h3 className="font-sans text-title">{module.name}</h3>
      <p className="text-body-sm text-muted">{module.description}</p>
    </li>
  );
}
