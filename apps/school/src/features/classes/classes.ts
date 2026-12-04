import type { Level, SchoolClass } from "./api";

/** Classes & sections (06/02), Add class / section (06/10), class detail (06/09). */

export interface ClassFilters {
  group: string;
  q: string;
}

export function classFiltersFrom(params: URLSearchParams): ClassFilters {
  return { group: params.get("group") ?? "", q: params.get("q") ?? "" };
}

export function classSearch(filters: ClassFilters): string {
  const params = new URLSearchParams();
  if (filters.group) params.set("group", filters.group);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

export interface LevelGroup {
  level: Level;
  classes: SchoolClass[];
}

/**
 * The levels to show, in school order, each with its classes from the (filtered) list. A
 * search shows only levels with a match; otherwise empty levels show too, so sections can be
 * added to them.
 */
export function levelGroups(
  levels: Level[],
  classes: SchoolClass[],
  filters: ClassFilters,
): LevelGroup[] {
  const byLevel = new Map<string, SchoolClass[]>();
  for (const item of classes)
    byLevel.set(item.level.id, [...(byLevel.get(item.level.id) ?? []), item]);
  return [...levels]
    .sort((a, b) => a.position - b.position)
    .filter((level) => !filters.group || level.group === filters.group)
    .map((level) => ({ level, classes: byLevel.get(level.id) ?? [] }))
    .filter((group) => !filters.q.trim() || group.classes.length > 0);
}

/** The groups that have levels, for the chips ("All levels", "Kindergarten", …). */
export function groupChips(levels: Level[]): { value: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const level of [...levels].sort((a, b) => a.position - b.position)) {
    if (!seen.has(level.group)) seen.set(level.group, level.group_label || level.group);
  }
  return [
    { value: "", label: "All levels" },
    ...[...seen].map(([value, label]) => ({ value, label })),
  ];
}

/** How full a class is: the bar on each card, red once it's full. */
export function fill(enrolled: number, capacity: number): { percent: number; full: boolean } {
  if (capacity <= 0) return { percent: 0, full: enrolled > 0 };
  return {
    percent: Math.min(100, Math.round((enrolled / capacity) * 100)),
    full: enrolled >= capacity,
  };
}

/** "JHS 1C" for one- or two-letter sections, "SHS 1 Science" for longer ones (the API's name). */
export function className(level: string, section: string): string {
  const clean = section.trim();
  if (!clean) return level;
  return clean.length <= 2 ? `${level}${clean}` : `${level} ${clean}`;
}

export interface ClassValues {
  level: string;
  section: string;
  room: string;
  capacity: string;
  class_teacher: string;
  copy: boolean;
}

export type ClassErrors = Partial<Record<keyof ClassValues, string>>;

export function validateClass(values: ClassValues): ClassErrors {
  const errors: ClassErrors = {};
  if (!values.level) errors.level = "Choose a grade level.";
  if (!values.section.trim()) errors.section = "Give the section a name, like C.";
  else if (values.section.trim().length > 20) errors.section = "Keep it to 20 characters.";
  const capacity = Number(values.capacity);
  if (!/^\d+$/.test(values.capacity.trim()) || capacity < 1 || capacity > 200) {
    errors.capacity = "Enter a number from 1 to 200.";
  }
  return errors;
}

/** POST classes/ (with copy_from) or PATCH classes/<id>/. */
export function classBody(values: ClassValues, copyFrom: string | null, editing: boolean) {
  return {
    ...(editing ? {} : { level: values.level }),
    section: values.section.trim(),
    room: values.room.trim(),
    capacity: Number(values.capacity),
    class_teacher: values.class_teacher || null,
    ...(editing ? {} : { copy_from: values.copy && copyFrom ? copyFrom : null }),
  };
}

export interface LevelValues {
  name: string;
  group: string;
  default_capacity: string;
  sections: string;
  apply_capacity: boolean;
}

export function validateLevel(values: LevelValues): Partial<Record<keyof LevelValues, string>> {
  const errors: Partial<Record<keyof LevelValues, string>> = {};
  if (!values.name.trim()) errors.name = "Give the grade level a name, like JHS 1.";
  const capacity = Number(values.default_capacity);
  if (!/^\d+$/.test(values.default_capacity.trim()) || capacity < 1 || capacity > 200) {
    errors.default_capacity = "Enter a number from 1 to 200.";
  }
  return errors;
}

/** "A, B" → ["A", "B"]: the sections a new level starts with. */
export function sectionList(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,\s]+/)
    .map((item) => item.trim().toUpperCase())
    .filter((item) => item && !seen.has(item) && (seen.add(item), true));
}

/** A teacher's part in a class on "My classes": "Class teacher · Mathematics, Science". */
export function myRole(mine: { class_teacher: boolean; subjects: string[] } | undefined): string {
  if (!mine) return "";
  return [mine.class_teacher ? "Class teacher" : "", mine.subjects.join(", ")]
    .filter(Boolean)
    .join(" · ");
}
