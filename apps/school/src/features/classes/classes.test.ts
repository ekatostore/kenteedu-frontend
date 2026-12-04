import { describe, expect, it } from "vitest";

import type { Level, SchoolClass } from "./api";
import {
  classBody,
  className,
  classFiltersFrom,
  classSearch,
  fill,
  groupChips,
  levelGroups,
  sectionList,
  validateClass,
  myRole,
} from "./classes";

const level = (id: string, name: string, group: string, position: number): Level => ({
  id,
  name,
  stage: "",
  group,
  group_label: group.toUpperCase(),
  position,
  default_capacity: 40,
  grading_scale: null,
  classes: [],
});

const klass = (id: string, levelId: string, name: string): SchoolClass => ({
  id,
  name,
  section: name.slice(-1),
  level: { id: levelId, name: name.slice(0, -1) },
  room: "",
  capacity: 40,
  enrolled: 38,
  class_teacher: null,
});

const levels = [
  level("j2", "JHS 2", "jhs", 11),
  level("j1", "JHS 1", "jhs", 10),
  level("p6", "Primary 6", "primary", 9),
];
const classes = [
  klass("a", "j1", "JHS 1A"),
  klass("b", "j1", "JHS 1B"),
  klass("c", "j2", "JHS 2A"),
];

describe("classes", () => {
  it("keeps filters in the address", () => {
    const filters = classFiltersFrom(new URLSearchParams("group=jhs&q=1A"));
    expect(classSearch(filters)).toBe("?group=jhs&q=1A");
    expect(classSearch({ group: "", q: " " })).toBe("");
  });

  it("groups classes by level in school order", () => {
    const all = levelGroups(levels, classes, { group: "", q: "" });
    expect(all.map((group) => [group.level.name, group.classes.length])).toEqual([
      ["Primary 6", 0],
      ["JHS 1", 2],
      ["JHS 2", 1],
    ]);
    expect(
      levelGroups(levels, [classes[0] as SchoolClass], { group: "", q: "1A" }).map(
        (g) => g.level.name,
      ),
    ).toEqual(["JHS 1"]);
    expect(
      levelGroups(levels, classes, { group: "primary", q: "" }).map((g) => g.level.name),
    ).toEqual(["Primary 6"]);
    expect(groupChips(levels).map((chip) => chip.label)).toEqual(["All levels", "PRIMARY", "JHS"]);
  });

  it("names, fills and sends classes", () => {
    expect(className("JHS 1", "C")).toBe("JHS 1C");
    expect(className("SHS 1", "Science")).toBe("SHS 1 Science");
    expect(fill(38, 40)).toEqual({ percent: 95, full: false });
    expect(fill(41, 40)).toEqual({ percent: 100, full: true });
    const values = {
      level: "j1",
      section: " c ",
      room: "Room 11",
      capacity: "40",
      class_teacher: "",
      copy: true,
    };
    expect(validateClass(values)).toEqual({});
    expect(validateClass({ ...values, capacity: "0", section: "" })).toEqual({
      section: "Give the section a name, like C.",
      capacity: "Enter a number from 1 to 200.",
    });
    expect(classBody(values, "a", false)).toEqual({
      level: "j1",
      section: "c",
      room: "Room 11",
      capacity: 40,
      class_teacher: null,
      copy_from: "a",
    });
    expect(classBody(values, "a", true)).toEqual({
      section: "c",
      room: "Room 11",
      capacity: 40,
      class_teacher: null,
    });
    expect(sectionList("a, b  B,c")).toEqual(["A", "B", "C"]);
  });
});

describe("my classes", () => {
  it("says what the teacher does in each class", () => {
    expect(myRole({ class_teacher: true, subjects: [] })).toBe("Class teacher");
    expect(myRole({ class_teacher: false, subjects: ["Mathematics", "Science"] })).toBe(
      "Mathematics, Science",
    );
    expect(myRole({ class_teacher: true, subjects: ["Mathematics"] })).toBe(
      "Class teacher · Mathematics",
    );
    expect(myRole(undefined)).toBe("");
  });
});
