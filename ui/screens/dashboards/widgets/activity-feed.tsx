import { Bot } from "lucide-react";
import { Fragment } from "react";
import { memberLabel } from "../../../../document-models/shared/handles.js";
import type { FilterSet } from "../../../../packages/filters/src/index.js";
import { GitHubMark } from "../../../components/github-mark.js";
import { useOpenIssue } from "../../../lib/links.js";
import { formatDate, t, type MessageKey } from "../../../strings/index.js";
import { MemberAvatar } from "../../views/issue-bits.js";
import { useViewsWorkspace } from "../../views/data/use-workspace.js";
import { useDashboardsApi, type ActivityRow } from "../api.js";
import { NoMatchNote, StateView } from "../state-view.js";
import { useWidgetData } from "../use-widget-data.js";
import { keyOf, queryOf, type WidgetProps } from "./shared.js";

const localDay = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/** "Today", "Yesterday", or the date, for the day `at` falls on in the viewer's time zone. */
export function dayHeading(at: string, now = new Date()): string {
  const date = new Date(at);
  if (localDay(date) === localDay(now)) return t("dashboards.activity.today");
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (localDay(date) === localDay(yesterday))
    return t("dashboards.activity.yesterday");
  return formatDate(date, now);
}

const timeOfDay = (at: string) =>
  new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function ActivityFeedWidget(props: WidgetProps) {
  const { values, context, actions } = props;
  const api = useDashboardsApi();
  const open = useOpenIssue();
  const data = useViewsWorkspace();
  const members = data?.members ?? [];
  const filters = values.filters as FilterSet;
  const families = values.types as string[];
  const actor = values.actor as string | null;
  const limit = values.limit as number;
  const { state, retry } = useWidgetData(
    api
      ? async () =>
          (
            await api.activityFeed(queryOf(context, filters), {
              actor,
              families,
              first: limit,
            })
          ).rows
      : undefined,
    {
      key: keyOf(context, filters, families, actor, limit),
      workspaceId: context.workspaceId,
      signal: props.signal,
    },
  );
  const github = (row: ActivityRow) =>
    row.actor.kind === "GITHUB" || row.family === "GITHUB";
  const nameOf = (row: ActivityRow) => {
    if (row.actor.label) return row.actor.label;
    if (github(row) && !row.actor.address)
      return t("dashboards.activity.github");
    const member = members.find((m) => m.address === row.actor.address);
    if (member) return memberLabel(member);
    return row.actor.address
      ? row.actor.address.slice(0, 8)
      : t("dashboards.activity.someone");
  };
  const avatarOf = (row: ActivityRow) => {
    if (row.actor.kind === "AGENT")
      return (
        <span className="flex size-4.5 shrink-0 items-center justify-center rounded-[5px] bg-muted text-muted-foreground">
          <Bot className="size-3" aria-hidden />
        </span>
      );
    if (row.actor.address && data)
      return <MemberAvatar address={row.actor.address} data={data} size={18} />;
    if (github(row))
      return (
        <span className="flex size-4.5 shrink-0 items-center justify-center rounded-[5px] bg-muted text-muted-foreground">
          <GitHubMark className="size-3" />
        </span>
      );
    return (
      <span
        aria-hidden
        className="size-4.5 shrink-0 rounded-full border border-dashed border-input"
      />
    );
  };
  return (
    <StateView state={state} retry={retry} shape="list">
      {(rows) =>
        rows.length === 0 ? (
          <NoMatchNote onEditFilters={actions.editFilters} />
        ) : (
          <ul className="-mx-1.5 flex min-h-0 flex-1 flex-col overflow-auto pb-1 text-sm">
            {rows.map((row, i) => {
              const heading = dayHeading(row.at);
              const first = i === 0 || dayHeading(rows[i - 1].at) !== heading;
              return (
                <Fragment key={row.id}>
                  {first && (
                    <li
                      className={`sticky top-0 z-10 bg-background px-1.5 pb-0.5 text-[11px] font-medium text-muted-foreground ${i === 0 ? "" : "pt-2"}`}
                    >
                      {heading}
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      title={row.issueTitle}
                      className="flex min-h-7.5 w-full items-center gap-2 rounded-md px-1.5 py-0.5 text-start hover:bg-accent"
                      onClick={() =>
                        open(context.slug, row.issueKey ?? row.issueId)
                      }
                    >
                      {avatarOf(row)}
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{nameOf(row)}</span>{" "}
                        {t(
                          `dashboards.activity.verb.${row.family}` as MessageKey,
                        )}{" "}
                        {row.issueKey ?? ""}{" "}
                        <span className="text-muted-foreground">
                          {row.issueTitle}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {timeOfDay(row.at)}
                      </span>
                    </button>
                  </li>
                </Fragment>
              );
            })}
          </ul>
        )
      }
    </StateView>
  );
}
