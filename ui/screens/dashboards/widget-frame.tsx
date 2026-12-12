// One widget on the page (12 §5.8): a borderless section with a quiet header
// (title, then a muted line of context) and a hairline, then the body.
// Outside edit mode its menu has Open as view and Refresh and shows on hover
// or focus; in edit mode a drag handle, settings, remove and a resize corner.
import { GripVertical, MoreHorizontal, Trash2 } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu.js";
import { cn } from "../../lib/utils.js";
import { t, type MessageKey } from "../../strings/index.js";
import { catalogEntry } from "./catalog.js";
import type { ConfigValues } from "./config.js";
import type { Handles } from "./grid.js";
import type { Widget } from "./overview.js";

const HeaderSlot = createContext<HTMLElement | null>(null);

/** Context a body adds to its widget's header, after the context its config gives. */
export function HeaderNote(props: { children: ReactNode }) {
  const slot = useContext(HeaderSlot);
  return slot ? createPortal(props.children, slot) : null;
}

/** What a widget's config says it shows, as a few muted words for its header. */
export function headerContextOf(type: string, values: ConfigValues): string {
  switch (type) {
    case "breakdown":
      return t(`dashboards.context.by.${values.by as string}` as MessageKey);
    case "throughput":
      return values.granularity === "WEEK"
        ? t("dashboards.context.weeks", { count: values.weeks as number })
        : t("dashboards.context.days", { count: values.days as number });
    case "burnup": {
      const source =
        values.source === "CYCLE"
          ? values.cycleId && values.cycleId !== "active"
            ? t("dashboards.context.cycle")
            : t("dashboards.context.activeCycle")
          : values.source === "INITIATIVE"
            ? t("dashboards.context.initiative")
            : t("dashboards.context.days", { count: values.days as number });
      return values.measure === "POINTS"
        ? t("dashboards.context.inPoints", { source })
        : source;
    }
    case "pulse":
      return t(
        `dashboards.context.pulse.${values.granularity as string}` as MessageKey,
      );
    case "recent_issues":
      return values.sort === "UPDATED"
        ? t("dashboards.context.byUpdate")
        : t("dashboards.context.byCreation");
    case "initiative_progress":
      return (values.initiativeIds as string[]).length
        ? t("dashboards.context.picked", {
            count: (values.initiativeIds as string[]).length,
          })
        : t("dashboards.context.plannedActive");
    default:
      return "";
  }
}

export function WidgetFrame(props: {
  widget: Widget;
  handles: Handles | null;
  editing: boolean;
  context: string;
  onOpenAsView?: () => void;
  onRefresh: () => void;
  onRemove: () => void;
  settings: ReactNode;
  children: ReactNode;
}) {
  const { widget, handles } = props;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const entry = catalogEntry(widget.type);
  const title =
    widget.title?.trim() ||
    (entry ? t(entry.name) : t("dashboards.unsupported"));
  const tile = widget.type === "issue_count";
  return (
    <section
      aria-label={title}
      data-widget-type={widget.type}
      className="group/widget flex h-full min-h-0 flex-col rounded-sm data-[editing=true]:border data-[editing=true]:border-dashed"
      data-editing={props.editing}
    >
      <header
        className={cn(
          "flex h-8 shrink-0 items-center gap-1.5",
          !tile && "border-b",
          props.editing && "ps-1 pe-0.5",
        )}
        data-testid="widget-header"
      >
        {props.editing && handles && (
          <span
            role="button"
            tabIndex={0}
            aria-label={t("dashboards.edit.drag")}
            className="cursor-grab touch-none text-muted-foreground"
            {...handles.drag}
          >
            <GripVertical className="size-4" />
          </span>
        )}
        <h3
          title={title}
          className={cn(
            "min-w-0 shrink truncate font-medium",
            tile ? "text-[13px] text-muted-foreground" : "text-sm",
          )}
        >
          {title}
        </h3>
        <span
          data-testid="widget-context"
          className="flex min-w-0 flex-1 gap-1 truncate text-xs whitespace-nowrap text-muted-foreground"
        >
          {props.context && <span className="truncate">{props.context}</span>}
          <span
            ref={setSlot}
            className="truncate empty:hidden not-first:before:me-1 not-first:before:content-['·']"
          />
        </span>
        {props.editing ? (
          <>
            {props.settings}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("dashboards.edit.remove")}
              onClick={props.onRemove}
            >
              <Trash2 className="size-4" />
            </Button>
          </>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("dashboards.widget.menu")}
                className="text-muted-foreground [@media(hover:hover)]:opacity-0 group-focus-within/widget:opacity-100 group-hover/widget:opacity-100 data-[state=open]:opacity-100"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {entry?.openAsView && props.onOpenAsView && (
                <DropdownMenuItem onSelect={props.onOpenAsView}>
                  {t("dashboards.widget.openAsView")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={props.onRefresh}>
                {t("dashboards.widget.refresh")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      <div
        className={cn(
          "@container flex min-h-0 flex-1 flex-col overflow-hidden pt-2",
          props.editing && "px-2 pb-1",
        )}
      >
        <HeaderSlot.Provider value={slot}>{props.children}</HeaderSlot.Provider>
      </div>
      {props.editing && handles && (
        <span
          role="separator"
          aria-label={t("dashboards.edit.resize")}
          className="absolute end-0 bottom-0 size-3 cursor-nwse-resize touch-none rounded-br-sm border-e-2 border-b-2 border-muted-foreground"
          {...handles.resize}
        />
      )}
    </section>
  );
}
