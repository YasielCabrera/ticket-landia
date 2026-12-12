import { describe, expect, it } from "vitest";
import type { FilterSet } from "../../../packages/filters/src/index.js";
import { barFilters, type DrillProject } from "./drill.js";

const inProject: DrillProject = {
  labels: [
    { id: "l-1", name: "Bug" },
    { id: "l-2", name: "bug" },
    { id: "l-3", name: "Chore" },
  ],
};
const scope = (project: boolean) => (project ? inProject : null);

const none: FilterSet = { version: 1, match: "all", conditions: [] };
const added = (filters: FilterSet | null) => filters?.conditions.at(-1);

describe("barFilters", () => {
  it.each([
    ["STATUS", "s-1", true, { field: "status", op: "is", values: ["s-1"] }],
    [
      "STATUS",
      "STARTED",
      false,
      { field: "statusCategory", op: "is", values: ["STARTED"] },
    ],
    [
      "PRIORITY",
      "HIGH",
      true,
      { field: "priority", op: "is", values: ["HIGH"] },
    ],
    ["PROJECT", "p-1", false, { field: "project", op: "is", values: ["p-1"] }],
    ["ASSIGNEE", "none", true, { field: "assignee", op: "is", values: [null] }],
    [
      "ASSIGNEE",
      "0xabc",
      true,
      { field: "assignee", op: "is", values: ["0xabc"] },
    ],
    ["LABEL", "none", true, { field: "labels", op: "is", values: [null] }],
    [
      "LABEL",
      "label:bug",
      true,
      { field: "labels", op: "is", values: ["l-1", "l-2"] },
    ],
    [
      "LABEL",
      "label:bug",
      false,
      { field: "labels", op: "is", values: ["name:bug"] },
    ],
  ])("%s bar %s (project %s) adds %o", (by, key, project, condition) => {
    expect(added(barFilters(none, by, key, scope(project)))).toMatchObject(
      condition,
    );
  });

  it.each([
    ["other", "STATUS", "other", true],
    ["a category that isn't one", "STATUS", "none", false],
    ["an unknown priority", "PRIORITY", "SOON", true],
    ["a project bar inside a project", "PROJECT", "p-1", true],
    ["a label key of another form", "LABEL", "l-1", true],
    ["a label the project doesn't have", "LABEL", "label:gone", true],
    [
      "a GitHub login, which the filter bar can't name",
      "ASSIGNEE",
      "gh:octo",
      false,
    ],
    ["an unknown dimension", "CYCLE", "c-1", true],
  ])("opens nothing for %s", (_, by, key, project) => {
    expect(barFilters(none, by, key, scope(project))).toBeNull();
  });

  it("keeps the widget's conditions and adds the row's with AND", () => {
    const widget: FilterSet = {
      version: 1,
      match: "all",
      conditions: [
        { id: "drill", field: "priority", op: "is", values: ["HIGH"] },
      ],
    };
    const next = barFilters(widget, "STATUS", "STARTED", null)!;
    expect(next.match).toBe("all");
    expect(next.conditions).toHaveLength(2);
    expect(next.conditions[0]).toEqual(widget.conditions[0]);
    expect(new Set(next.conditions.map((c) => c.id)).size).toBe(2);
  });

  it("turns a one-condition any into all", () => {
    const widget: FilterSet = {
      version: 1,
      match: "any",
      conditions: [{ id: "a", field: "priority", op: "is", values: ["HIGH"] }],
    };
    expect(barFilters(widget, "STATUS", "STARTED", null)?.match).toBe("all");
  });

  it("opens nothing when the widget matches any of several conditions", () => {
    const widget: FilterSet = {
      version: 1,
      match: "any",
      conditions: [
        { id: "a", field: "priority", op: "is", values: ["HIGH"] },
        { id: "b", field: "priority", op: "is", values: ["URGENT"] },
      ],
    };
    expect(barFilters(widget, "STATUS", "STARTED", null)).toBeNull();
  });
});
