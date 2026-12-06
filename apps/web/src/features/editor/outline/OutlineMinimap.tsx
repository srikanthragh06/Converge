import { useEffect, useRef, useState, type RefObject } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import {
    activeHeadingIdAtom,
    isOutlineVisibleAtom,
    outlineEntriesAtom,
    outlinePinnedAtom,
    TITLE_ENTRY_ID,
} from "@/atoms/outline";
import { cn } from "@/lib/utils";
import type { EditorInstance } from "@/features/editor/lib/checkpointDiffUtils";
import jumpToHeadingAndEdit from "./jumpToHeadingAndEdit";
import OutlineCard from "./OutlineCard";
import scrollToHeading from "./scrollToHeading";

const DASH_WIDTHS_PX = [22, 18, 15, 12]; // by heading level: title, H1, H2, H3 and deeper
const DASH_HEIGHT_PX = 3;
const DASH_GAP_PX = 9;
const HIT_PADDING_PX = 8; // vertical padding that makes the dashes easier to hover
const CLOSE_DELAY_MS = 150; // how long the card stays after the pointer leaves

/**
 * The collapsed outline: a thin column of dashes at the right edge of the
 * editor, one per outline entry, with the current section in the accent
 * colour. Hovering or focusing it expands it into the floating outline card,
 * which closes 150 ms after the pointer or focus leaves. Rendered as the
 * first child of the editor's scroll container, in a zero-height sticky box,
 * so it stays put while the page scrolls and needs no wrapper around the
 * scroller. Desktop only, hidden when the document has no headings, and
 * hidden from `xl` up while the outline is pinned (the pinned column
 * replaces it).
 * @param scrollRef - the editor's scroll container, scrolled when an entry is chosen
 * @param editor - the live editor, where a keyboard jump places the text cursor
 */
const OutlineMinimap = ({
    scrollRef,
    editor,
}: {
    scrollRef: RefObject<HTMLDivElement | null>;
    editor: EditorInstance | null;
}) => {
    const isVisible = useAtomValue(isOutlineVisibleAtom);
    const entries = useAtomValue(outlineEntriesAtom);
    const activeId = useAtomValue(activeHeadingIdAtom) ?? TITLE_ENTRY_ID; // above the first heading the title is current
    const isPinned = useAtomValue(outlinePinnedAtom);
    const setPinned = useSetAtom(outlinePinnedAtom);
    const [isOpen, setIsOpen] = useState(false); // whether the floating card is showing
    const closeTimerRef = useRef<number | undefined>(undefined); // pending delayed close

    // Stops a pending close from firing after unmount.
    useEffect(() => () => clearTimeout(closeTimerRef.current), []);

    /** Shows the card and cancels any pending close. */
    const open = () => {
        clearTimeout(closeTimerRef.current);
        setIsOpen(true);
    };

    /** Hides the card after a short delay, so crossing the gap between minimap and card doesn't close it. */
    const scheduleClose = () => {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = window.setTimeout(
            () => setIsOpen(false),
            CLOSE_DELAY_MS,
        );
    };

    /** Scrolls the editor to the chosen entry. */
    const handleSelect = (blockId: string) => {
        if (scrollRef.current) scrollToHeading(scrollRef.current, blockId);
    };

    /** Jumps to the entry and puts the text cursor there, for keyboard use. */
    const handleActivate = (blockId: string) => {
        if (scrollRef.current)
            jumpToHeadingAndEdit(editor, scrollRef.current, blockId);
    };

    /** Pins the outline and closes the card, so it doesn't reappear open when the outline is unpinned. */
    const handlePin = () => {
        setIsOpen(false);
        setPinned(true);
    };

    if (!isVisible) return null;

    const naturalHeight =
        entries.length * (DASH_HEIGHT_PX + DASH_GAP_PX) -
        DASH_GAP_PX +
        HIT_PADDING_PX * 2; // exact height at which the gap between dashes is DASH_GAP_PX

    return (
        <div
            className={cn(
                "sticky top-0 z-30 hidden h-0 sm:block",
                isPinned && "xl:hidden",
            )}
            onMouseEnter={open}
            onMouseLeave={scheduleClose}
            onFocus={open}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) scheduleClose();
            }}
            onKeyDown={(e) => {
                if (e.key === "Escape") setIsOpen(false);
            }}
        >
            {/* Long outlines squeeze the gaps instead of running off the screen. */}
            <div
                className="absolute right-6 top-10"
                style={{
                    height: `min(${naturalHeight}px, calc(100vh - 9rem))`,
                }}
            >
                <button
                    type="button"
                    onClick={open}
                    aria-label="Document outline"
                    aria-expanded={isOpen}
                    className="flex h-full flex-col items-end justify-between rounded-md px-3 py-2 outline-none focus-visible:ring-2"
                >
                    {entries.map((entry) => (
                        <span
                            key={entry.blockId}
                            style={{
                                width: DASH_WIDTHS_PX[Math.min(entry.level, 3)],
                            }}
                            className={cn(
                                "h-[3px] shrink-0 rounded-full transition-colors",
                                entry.blockId === activeId
                                    ? "bg-gold"
                                    : "bg-line-strong",
                            )}
                        />
                    ))}
                </button>
            </div>
            {isOpen && (
                <OutlineCard
                    onSelect={handleSelect}
                    onActivate={handleActivate}
                    onPin={handlePin}
                />
            )}
        </div>
    );
};

export default OutlineMinimap;
