import type { FilterSet } from "../../../../packages/filters/src/index.js";
import { formatDate, t } from "../../../strings/index.js";
import { useDashboardsApi, type PulseColumn } from "../api.js";
import { StateView } from "../state-view.js";
import { useWidgetData } from "../use-widget-data.js";
import { keyOf, queryOf, useSize, type WidgetProps } from "./shared.js";

const LEVEL_CLASS = [
  "bg-muted",
  "bg-foreground/15",
  "bg-foreground/35",
  "bg-foreground/60",
  "bg-foreground/90",
];
const CELL = 12;
const GAP = 2;

/** A cell's level is its quartile among the non-empty cells shown (12 §3.8). */
export function pulseLevels(columns: PulseColumn[]): number[][] {
  const filled = columns
    .flatMap((column) => column.cells)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  const at = (share: number) =>
    filled[Math.min(filled.length - 1, Math.floor(filled.length * share))] ?? 0;
  const cuts = [at(0.25), at(0.5), at(0.75)];
  return columns.map((column) =>
    column.cells.map((n) =>
      n <= 0 ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : 4,
    ),
  );
}

/** When cell `row` of a column starting at `start` begins, for the unit the pulse is drawn in. */
function cellStart(start: string, row: number, unit: string): Date {
  const date = new Date(start);
  if (unit === "HOUR") date.setHours(date.getHours() + row);
  else date.setDate(date.getDate() + (unit === "DAY" ? row : row * 7));
  return date;
}

const month = (date: Date) =>
  new Intl.DateTimeFormat(undefined, { month: "short" }).format(date);
const weekday = (offset: number) =>
  new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
    new Date(2026, 0, 5 + offset),
  );
const hour = (date: Date) =>
  new Intl.DateTimeFormat(undefined, { hour: "numeric" }).format(date);

export function PulseWidget(props: WidgetProps) {
  const { values, context } = props;
  const api = useDashboardsApi();
  const filters = values.filters as FilterSet;
  const unit = values.granularity as string;
  const who = values.who as string;
  const [measure, { width }] = useSize();
  const columns = Math.max(1, Math.min(60, Math.floor(width / (CELL + GAP))));
  const { state, retry } = useWidgetData(
    api && width > 0
      ? () => api.pulse(queryOf(context, filters), unit, columns, who)
      : undefined,
    {
      key: keyOf(context, filters, unit, who, columns),
      workspaceId: context.workspaceId,
      clock: true,
      signal: props.signal,
    },
  );
  return (
    <div className="flex min-h-0 w-full flex-1 gap-0.5">
      {unit === "DAY" && (
        <div
          aria-hidden
          className="flex w-6.5 shrink-0 flex-col gap-0.5 pt-4 text-[10px] leading-3 text-muted-foreground"
        >
          {Array.from({ length: 7 }, (_, row) => (
            <span key={row} className="h-3">
              {row % 2 === 0 && row < 6 ? weekday(row) : ""}
            </span>
          ))}
        </div>
      )}
      <div ref={measure} className="flex min-h-0 min-w-0 flex-1 flex-col">
        <StateView state={state} retry={retry} shape="chart">
          {(data) => <Heatmap columns={data} unit={unit} />}
        </StateView>
      </div>
    </div>
  );
}

function Heatmap(props: { columns: PulseColumn[]; unit: string }) {
  const { columns, unit } = props;
  const levels = pulseLevels(columns);
  const describe = (start: string, row: number, count: number) => {
    const at = cellStart(start, row, unit);
    return t("dashboards.pulse.cell", {
      date: unit === "HOUR" ? `${formatDate(at)} ${hour(at)}` : formatDate(at),
      count,
    });
  };
  const months =
    unit === "WEEK"
      ? []
      : columns.map((column, i) => {
          const here = month(new Date(column.start));
          return i === 0 || here !== month(new Date(columns[i - 1].start))
            ? here
            : "";
        });
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
      <div className="flex min-w-0 flex-col">
        <div
          aria-hidden
          className="mb-0.5 flex h-3.5 gap-0.5 text-[10px] text-muted-foreground"
        >
          {months.map((label, i) => (
            <span
              key={columns[i].start}
              className="w-3 shrink-0 overflow-visible whitespace-nowrap"
            >
              {label}
            </span>
          ))}
        </div>
        <div
          className="flex gap-0.5"
          role="img"
          aria-label={t("dashboards.type.pulse")}
        >
          {columns.map((column, c) => (
            <div key={column.start} className="flex flex-col gap-0.5">
              {column.cells.map((count, r) => (
                <span
                  key={r}
                  data-level={levels[c][r]}
                  title={describe(column.start, r, count)}
                  className={`size-3 rounded-[3px] ${LEVEL_CLASS[levels[c][r]]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          {t("dashboards.pulse.less")}
          {LEVEL_CLASS.map((level) => (
            <span
              key={level}
              aria-hidden
              className={`size-3 rounded-[3px] ${level}`}
            />
          ))}
          {t("dashboards.pulse.more")}
        </span>
      </p>
    </div>
  );
}
