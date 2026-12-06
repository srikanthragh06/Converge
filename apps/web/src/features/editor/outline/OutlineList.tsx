import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type FocusEvent,
    type KeyboardEvent,
} from "react";
import { useAtom, useAtomValue } from "jotai";
import {
    activeHeadingIdAtom,
    outlineEntriesAtom,
    outlineExpansionOverridesAtom,
    TITLE_ENTRY_ID,
    type OutlineHeading,
} from "@/atoms/outline";
import buildOutlineRows from "./buildOutlineRows";
import OutlineRow from "./OutlineRow";

/**
 * The outline as a keyboard-navigable tree with the current section
 * highlighted. Keeps the current row in view when the list is taller than its
 * container. Keyboard: ↑↓ move between rows (↑ on the first row calls
 * `onExitUp`), → expands and ← collapses the focused heading, ↵ activates it
 * and esc calls `onEscape`. Only one row is in the tab order, so Tab passes
 * through the list in one stop.
 * While a filter is active the matching headings show flat, with the matched
 * text highlighted and the keyboard cursor row (or the focused row, once focus
 * is in the list) highlighted instead of the current section.
 * @param onSelect - called with the block id of the row that was clicked
 * @param filtered - the active filter: its text, the matching entries and the cursor row's block id
 * @param onActivate - called with the block id of the focused row on ↵; defaults to onSelect
 * @param onEscape - called on esc inside the list; when unset the key is left to the parent
 * @param onExitUp - called on ↑ from the first row
 */
const OutlineList = ({
    onSelect,
    filtered,
    onActivate,
    onEscape,
    onExitUp,
}: {
    onSelect: (blockId: string) => void;
    filtered?: {
        query: string;
        matches: OutlineHeading[];
        cursorId: string | null;
    };
    onActivate?: (blockId: string) => void;
    onEscape?: () => void;
    onExitUp?: () => void;
}) => {
    const entries = useAtomValue(outlineEntriesAtom);
    const activeId = useAtomValue(activeHeadingIdAtom) ?? TITLE_ENTRY_ID; // above the first heading the title is current
    const [expansionOverrides, setExpansionOverrides] = useAtom(
        outlineExpansionOverridesAtom,
    );
    const [focusedId, setFocusedId] = useState<string | null>(null); // row the keyboard focus last landed on, the one row in the tab order
    const [hasFocus, setHasFocus] = useState(false); // whether keyboard focus is inside the list
    const listRef = useRef<HTMLDivElement>(null); // for scrolling a row into view
    const rows = useMemo(() => {
        if (filtered)
            return filtered.matches.map((heading) => ({
                heading,
                depth: 0,
                hasChildren: false,
                isCollapsed: false,
            }));
        return buildOutlineRows(entries, activeId, expansionOverrides);
    }, [filtered, entries, activeId, expansionOverrides]);

    const focusedRowId = rows.some((row) => row.heading.blockId === focusedId)
        ? focusedId
        : null; // the focused row, unless a filter or collapse removed it

    // The row to highlight: the current section, or when it sits inside a collapsed branch, the nearest visible heading before it (its collapsed ancestor). While filtering, the focused row once focus is in the list, else the cursor row.
    const highlightedId = useMemo(() => {
        if (filtered)
            return hasFocus && focusedRowId ? focusedRowId : filtered.cursorId;
        const visibleIds = new Set<string>();
        for (const row of rows) visibleIds.add(row.heading.blockId);
        let index = entries.findIndex((entry) => entry.blockId === activeId);
        if (index === -1) return activeId;
        while (index > 0 && !visibleIds.has(entries[index].blockId)) index--;
        return entries[index].blockId;
    }, [rows, entries, activeId, filtered, hasFocus, focusedRowId]);

    // The one row in the tab order: the focused row, else the highlighted one, else the first.
    let tabbableId = rows.length > 0 ? rows[0].heading.blockId : null;
    if (rows.some((row) => row.heading.blockId === highlightedId))
        tabbableId = highlightedId;
    if (focusedRowId) tabbableId = focusedRowId;

    /** Scrolls only this list so a row is visible: scrollIntoView would also scroll the editor, which holds the hover card, and cancel a jump in progress. */
    const keepRowInView = (row: Element | null | undefined) => {
        const list = listRef.current;
        if (!list || !row) return;
        const listRect = list.getBoundingClientRect();
        const rowRect = row.getBoundingClientRect();
        if (rowRect.top < listRect.top)
            list.scrollTop -= listRect.top - rowRect.top;
        else if (rowRect.bottom > listRect.bottom)
            list.scrollTop += rowRect.bottom - listRect.bottom;
    };

    // Keeps the highlighted row visible as the section changes.
    useEffect(() => {
        keepRowInView(listRef.current?.querySelector('[aria-current="true"]'));
    }, [highlightedId]);

    /** Opens or closes one heading and remembers the choice. */
    const setOpen = (blockId: string, isOpen: boolean) => {
        setExpansionOverrides({ ...expansionOverrides, [blockId]: isOpen });
    };

    /** Moves keyboard focus to a row and makes it the one in the tab order. */
    const focusRow = (blockId: string) => {
        setFocusedId(blockId);
        const row = listRef.current?.querySelector<HTMLElement>(
            `[data-outline-id="${CSS.escape(blockId)}"]`,
        );
        row?.focus({ preventScroll: true });
        keepRowInView(row);
    };

    /** Remembers which row has focus, so the tab order and the filter highlight follow it. */
    const handleFocus = (e: FocusEvent<HTMLDivElement>) => {
        setHasFocus(true);
        const row = (e.target as HTMLElement).closest<HTMLElement>(
            "[data-outline-id]",
        );
        if (row?.dataset.outlineId) setFocusedId(row.dataset.outlineId);
    };

    /** Notes when focus leaves the list altogether. */
    const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHasFocus(false);
    };

    /** The tree keys, from whichever row has focus. */
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const rowElement = (e.target as HTMLElement).closest<HTMLElement>(
            "[data-outline-id]",
        );
        const index = rows.findIndex(
            (row) => row.heading.blockId === rowElement?.dataset.outlineId,
        );
        if (!rowElement || index === -1) return;
        const row = rows[index];
        const blockId = row.heading.blockId;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (index < rows.length - 1)
                focusRow(rows[index + 1].heading.blockId);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (index > 0) focusRow(rows[index - 1].heading.blockId);
            else onExitUp?.();
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            if (row.hasChildren && row.isCollapsed) setOpen(blockId, true);
        } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            if (row.hasChildren && !row.isCollapsed) {
                setOpen(blockId, false);
            } else if (!filtered && row.heading.level > 0) {
                // Nothing to collapse: go to the parent, the closest earlier row with a lower level (the title is never a parent).
                for (let i = index - 1; i >= 0; i--) {
                    const level = rows[i].heading.level;
                    if (level > 0 && level < row.heading.level) {
                        focusRow(rows[i].heading.blockId);
                        break;
                    }
                }
            }
        } else if (e.key === "Enter" && e.target === rowElement) {
            e.preventDefault();
            (onActivate ?? onSelect)(blockId);
        } else if (e.key === "Escape" && onEscape) {
            e.preventDefault();
            onEscape();
        }
    };

    return (
        <div
            ref={listRef}
            role="tree"
            aria-label="Headings"
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="flex min-h-0 flex-col gap-0.5 overflow-y-auto"
        >
            {rows.map((row) => (
                <OutlineRow
                    key={row.heading.blockId}
                    row={row}
                    isActive={row.heading.blockId === highlightedId}
                    isTabbable={row.heading.blockId === tabbableId}
                    onSelect={() => onSelect(row.heading.blockId)}
                    onToggle={() =>
                        setOpen(row.heading.blockId, row.isCollapsed)
                    }
                    query={filtered?.query}
                />
            ))}
        </div>
    );
};

export default OutlineList;
