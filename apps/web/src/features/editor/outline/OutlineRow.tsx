import { LuChevronDown, LuChevronRight } from "react-icons/lu";
import { cn } from "@/lib/utils";
import type { OutlineRow as OutlineRowData } from "./buildOutlineRows";
import { splitByQuery } from "./outlineFilter";

const INDENT_STEP_PX = 14; // horizontal indent added per nesting step

/**
 * One line of the outline list: a ▾ / ▸ toggle in the left gutter when the
 * heading has children, and the heading text as a jump button. The current
 * section gets the selected background. The row itself is the tree item that
 * takes keyboard focus; its two buttons are for the mouse only.
 * @param row - what to show: heading, indent and toggle state
 * @param isActive - whether this is the current section
 * @param isTabbable - whether this is the one row reached with Tab
 * @param onSelect - jumps to the heading
 * @param onToggle - expands or collapses the heading's children
 * @param query - filter text; the parts of the heading that match it are shown in the accent colour
 */
const OutlineRow = ({
    row,
    isActive,
    isTabbable,
    onSelect,
    onToggle,
    query,
}: {
    row: OutlineRowData;
    isActive: boolean;
    isTabbable: boolean;
    onSelect: () => void;
    onToggle: () => void;
    query?: string;
}) => {
    const isEmphasized = row.heading.level <= 1; // the title and H1s read as group labels

    return (
        <div
            role="treeitem"
            data-outline-id={row.heading.blockId}
            tabIndex={isTabbable ? 0 : -1}
            aria-level={row.depth + 1}
            aria-expanded={row.hasChildren ? !row.isCollapsed : undefined}
            aria-current={isActive}
            className={cn(
                "group flex items-start rounded-lg outline-none",
                isActive
                    ? "bg-surface-selected"
                    : "focus-visible:bg-surface-hover",
            )}
            style={{ paddingLeft: row.depth * INDENT_STEP_PX }}
        >
            <span className="flex h-8 w-5 shrink-0 items-center justify-center">
                {row.hasChildren && (
                    <button
                        type="button"
                        onClick={onToggle}
                        tabIndex={-1}
                        aria-label={row.isCollapsed ? "Expand" : "Collapse"}
                        className="rounded p-0.5 text-fg-muted hover:text-fg"
                    >
                        {row.isCollapsed ? (
                            <LuChevronRight className="h-3 w-3" />
                        ) : (
                            <LuChevronDown className="h-3 w-3" />
                        )}
                    </button>
                )}
            </span>
            <button
                type="button"
                onClick={onSelect}
                tabIndex={-1}
                className={cn(
                    "min-w-0 flex-1 break-words py-1.5 pr-2 text-left text-[13px] leading-[1.35] group-focus-visible:text-gold",
                    isEmphasized
                        ? "font-semibold text-fg"
                        : "text-fg-secondary",
                    isActive && "text-fg",
                )}
            >
                {query
                    ? splitByQuery(row.heading.text, query).map((part, i) => (
                          <span
                              key={i}
                              className={part.isMatch ? "text-gold" : undefined}
                          >
                              {part.text}
                          </span>
                      ))
                    : row.heading.text}
            </button>
        </div>
    );
};

export default OutlineRow;
