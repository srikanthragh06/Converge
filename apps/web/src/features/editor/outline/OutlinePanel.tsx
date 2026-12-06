import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type RefObject,
} from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { LuPin, LuSearch } from "react-icons/lu";
import {
    activeHeadingIdAtom,
    outlineEntriesAtom,
    outlineFilterFocusRequestAtom,
    outlinePinnedAtom,
    TITLE_ENTRY_ID,
} from "@/atoms/outline";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Tooltip from "@/components/ui/Tooltip";
import type { EditorInstance } from "@/features/editor/lib/checkpointDiffUtils";
import jumpToHeadingAndEdit from "./jumpToHeadingAndEdit";
import { filterOutline } from "./outlineFilter";
import OutlineList from "./OutlineList";
import scrollToHeading from "./scrollToHeading";
import { OUTLINE_SHORTCUT_LABEL } from "./useOutlineShortcut";

/** A small keycap, as in the sidebar's shortcut hints. */
const KEY_CAP_CLASS =
    "rounded border border-line-strong px-1.5 py-0.5 font-sans text-[11px] leading-none text-fg-muted";

/**
 * The pinned outline: a 260px column beside the page with a filter input,
 * the outline list and a shortcut hint. Typing in the filter shows the
 * matching headings flat with a "3 of 5" count; ↓ moves focus from the
 * filter into the list, where ↑↓ walk the headings, → and ← expand and
 * collapse them, and ↑ on the first row returns to the filter. ↵ jumps to a
 * heading and puts the text cursor there; esc clears the filter, or from an
 * empty filter or the list hands focus back to the editor. Shown from `xl`
 * up only.
 * @param scrollRef - the editor's scroll container, scrolled when an entry is chosen
 * @param editor - the live editor, where a keyboard jump places the text cursor
 */
const OutlinePanel = ({
    scrollRef,
    editor,
}: {
    scrollRef: RefObject<HTMLDivElement | null>;
    editor: EditorInstance | null;
}) => {
    const entries = useAtomValue(outlineEntriesAtom);
    const activeId = useAtomValue(activeHeadingIdAtom) ?? TITLE_ENTRY_ID; // above the first heading the title is current
    const setPinned = useSetAtom(outlinePinnedAtom);
    const [wantsFocus, setWantsFocus] = useAtom(outlineFilterFocusRequestAtom); // the shortcut asked for the filter to be focused
    const [query, setQuery] = useState(""); // what the user typed in the filter
    const inputRef = useRef<HTMLInputElement>(null);
    const listBoxRef = useRef<HTMLDivElement>(null); // wraps the list, to move focus into it

    const isFiltering = query.trim() !== "";
    const matches = useMemo(
        () => filterOutline(entries, query),
        [entries, query],
    );
    // The cursor row, which ↵ in the filter jumps to: the current section if it matches, else the first match.
    let activeCursorId: string | null = null;
    if (matches.some((m) => m.blockId === activeId)) activeCursorId = activeId;
    else if (matches.length > 0) activeCursorId = matches[0].blockId;

    // Focuses the filter when the shortcut asked for it, including right after this panel mounts.
    useEffect(() => {
        if (!wantsFocus) return;
        inputRef.current?.focus();
        setWantsFocus(false);
    }, [wantsFocus, setWantsFocus]);

    /** Scrolls the editor to the chosen entry. */
    const handleSelect = (blockId: string) => {
        if (scrollRef.current) scrollToHeading(scrollRef.current, blockId);
    };

    /** Jumps to the entry and puts the text cursor there, for keyboard use. */
    const handleJump = (blockId: string) => {
        if (scrollRef.current)
            jumpToHeadingAndEdit(editor, scrollRef.current, blockId);
    };

    /** Hands keyboard focus back to the editor. */
    const focusEditor = () => {
        scrollRef.current
            ?.querySelector<HTMLElement>('[contenteditable="true"]')
            ?.focus();
    };

    /** ↓ moves focus into the list, ↵ jumps to the cursor row, esc clears the filter, or when it is empty returns focus to the editor. */
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            listBoxRef.current
                ?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')
                ?.focus();
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (activeCursorId) handleJump(activeCursorId);
        } else if (e.key === "Escape") {
            if (query !== "") {
                setQuery("");
            } else {
                inputRef.current?.blur();
                focusEditor();
            }
        }
    };

    return (
        <aside
            aria-label="On this page"
            className="hidden w-[260px] shrink-0 flex-col border-l border-line-subtle bg-surface xl:flex"
        >
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                    On this page
                </p>
                <Tooltip content="Unpin outline">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        pressed
                        onClick={() => setPinned(false)}
                        aria-label="Unpin outline"
                        className="text-gold hover:text-gold"
                    >
                        <LuPin />
                    </Button>
                </Tooltip>
            </div>
            <div className="px-4 pb-3">
                <Input
                    ref={inputRef}
                    data-outline-filter
                    icon={<LuSearch />}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Filter headings"
                    aria-label="Filter headings"
                    trailing={
                        isFiltering && (
                            <span className="whitespace-nowrap">
                                {matches.length} of {entries.length}
                            </span>
                        )
                    }
                />
            </div>
            <div ref={listBoxRef} className="flex min-h-0 flex-col px-3">
                <OutlineList
                    onSelect={handleSelect}
                    onActivate={handleJump}
                    onEscape={focusEditor}
                    onExitUp={() => inputRef.current?.focus()}
                    filtered={
                        isFiltering
                            ? { query, matches, cursorId: activeCursorId }
                            : undefined
                    }
                />
            </div>
            <div className="mx-4 mt-4 flex items-center gap-1.5 border-t border-line-subtle py-4 text-xs text-fg-muted">
                {isFiltering ? (
                    <span>↑↓ move · ↵ jump · esc clear</span>
                ) : (
                    <>
                        <span>Open &amp; filter</span>
                        <kbd className={KEY_CAP_CLASS}>
                            {OUTLINE_SHORTCUT_LABEL}
                        </kbd>
                    </>
                )}
            </div>
        </aside>
    );
};

export default OutlinePanel;
