import { useEffect, useMemo, useRef } from "react";
import { useAtom, useAtomValue } from "jotai";
import {
    activeHeadingIdAtom,
    outlineEntriesAtom,
    outlineToggledIdsAtom,
    TITLE_ENTRY_ID,
} from "@/atoms/outline";
import buildOutlineRows from "./buildOutlineRows";
import OutlineRow from "./OutlineRow";

/**
 * The outline as nested rows with the current section highlighted. Keeps
 * the current row in view when the list is taller than its container.
 * @param onSelect - called with the block id of the row that was clicked
 */
const OutlineList = ({ onSelect }: { onSelect: (blockId: string) => void }) => {
    const entries = useAtomValue(outlineEntriesAtom);
    const activeId = useAtomValue(activeHeadingIdAtom) ?? TITLE_ENTRY_ID; // above the first heading the title is current
    const [toggledIds, setToggledIds] = useAtom(outlineToggledIdsAtom);
    const listRef = useRef<HTMLDivElement>(null); // for scrolling the current row into view
    const rows = useMemo(
        () => buildOutlineRows(entries, toggledIds),
        [entries, toggledIds],
    );

    // The row to highlight: the current section, or when it sits inside a collapsed branch, the nearest visible heading before it (its collapsed ancestor).
    const highlightedId = useMemo(() => {
        const visibleIds = new Set<string>();
        for (const row of rows) visibleIds.add(row.heading.blockId);
        let index = entries.findIndex((entry) => entry.blockId === activeId);
        if (index === -1) return activeId;
        while (index > 0 && !visibleIds.has(entries[index].blockId)) index--;
        return entries[index].blockId;
    }, [rows, entries, activeId]);

    // Keeps the highlighted row visible as the section changes. Scrolls only this list: scrollIntoView would also scroll the editor, which holds this card, and cancel a jump in progress.
    useEffect(() => {
        const list = listRef.current;
        const row = list?.querySelector('[aria-current="true"]');
        if (!list || !row) return;
        const listRect = list.getBoundingClientRect();
        const rowRect = row.getBoundingClientRect();
        if (rowRect.top < listRect.top)
            list.scrollTop -= listRect.top - rowRect.top;
        else if (rowRect.bottom > listRect.bottom)
            list.scrollTop += rowRect.bottom - listRect.bottom;
    }, [highlightedId]);

    /** Flips one heading between expanded and collapsed. */
    const toggle = (blockId: string) => {
        const next = new Set(toggledIds);
        if (!next.delete(blockId)) next.add(blockId);
        setToggledIds(next);
    };

    return (
        <div
            ref={listRef}
            className="flex min-h-0 flex-col gap-0.5 overflow-y-auto"
        >
            {rows.map((row) => (
                <OutlineRow
                    key={row.heading.blockId}
                    row={row}
                    isActive={row.heading.blockId === highlightedId}
                    onSelect={() => onSelect(row.heading.blockId)}
                    onToggle={() => toggle(row.heading.blockId)}
                />
            ))}
        </div>
    );
};

export default OutlineList;
