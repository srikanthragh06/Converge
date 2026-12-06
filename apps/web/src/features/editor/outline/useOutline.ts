import { useCallback, useEffect, type RefObject } from "react";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import {
    activeHeadingIdAtom,
    outlineHeadingsAtom,
    outlineExpansionOverridesAtom,
    type OutlineHeading,
} from "@/atoms/outline";
import { syncStatusAtom } from "@/atoms/socket";
import type { EditorInstance } from "@/features/editor/lib/checkpointDiffUtils";
import collectHeadings from "./collectHeadings";
import { ACTIVE_LINE_RATIO } from "./scrollToHeading";

const RECOMPUTE_DEBOUNCE_MS = 150; // how long edits must pause before the heading list is rebuilt

/** Whether two heading lists are identical, so an unchanged rebuild can keep the old array and skip re-renders. */
const sameHeadings = (a: OutlineHeading[], b: OutlineHeading[]) => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (
            a[i].blockId !== b[i].blockId ||
            a[i].text !== b[i].text ||
            a[i].level !== b[i].level
        )
            return false;
    }
    return true;
};

/**
 * Keeps the document outline atoms up to date. Rebuilds the heading list
 * whenever the document changes (local or remote edits, debounced), after the
 * document's first sync, and when the editor changes; tracks the current
 * section from the editor's scroll position. Writes atoms only, so the page
 * that calls it doesn't re-render. Call it once, from the editor page.
 * @param editor - the live editor, or null until the document has loaded
 * @param scrollRef - the editor's scroll container
 */
const useOutline = (
    editor: EditorInstance | null,
    scrollRef: RefObject<HTMLDivElement | null>,
) => {
    const store = useStore(); // read and written from scroll handlers without subscribing this component
    const setHeadings = useSetAtom(outlineHeadingsAtom);
    const syncStatus = useAtomValue(syncStatusAtom); // the first sync lands as a change from "restoring"

    // Rebuilds the heading list from the editor, keeping the old array when nothing changed.
    const recompute = useCallback(() => {
        if (!editor) return;
        const t0 = performance.now(); // TEMP: phase 1 timing
        const blocks = editor.document;
        const t1 = performance.now(); // TEMP: phase 1 timing
        const next = collectHeadings(blocks);
        const t2 = performance.now(); // TEMP: phase 1 timing
        const isSame = sameHeadings(store.get(outlineHeadingsAtom), next);
        const t3 = performance.now(); // TEMP: phase 1 timing
        if (!isSame) setHeadings(next);
        const t4 = performance.now(); // TEMP: phase 1 timing
        console.log(
            `[outline] recompute ${(t4 - t0).toFixed(2)}ms: editor.document ${(t1 - t0).toFixed(2)}ms, walk ${(t2 - t1).toFixed(2)}ms, diff ${(t3 - t2).toFixed(2)}ms, atom ${isSame ? "unchanged (not set)" : `set in ${(t4 - t3).toFixed(2)}ms`}; ${next.length} headings`,
        ); // TEMP: phase 1 timing
    }, [editor, setHeadings, store]);

    // Rebuilds once for a new editor, then after every pause in editing, and clears the outline when the editor goes away.
    useEffect(() => {
        if (!editor) return;
        recompute();
        let timer: number | undefined;
        const unsubscribe = editor.onChange(() => {
            clearTimeout(timer);
            timer = window.setTimeout(recompute, RECOMPUTE_DEBOUNCE_MS);
        });
        return () => {
            unsubscribe();
            clearTimeout(timer);
            setHeadings([]);
            store.set(outlineExpansionOverridesAtom, {}); // a new document starts with the default expansion
        };
    }, [editor, recompute, setHeadings, store]);

    // The document's content lands after the editor exists, so rebuild once the sync has finished.
    useEffect(() => {
        if (syncStatus !== "restoring") recompute();
    }, [syncStatus, recompute]);

    // Tracks the current section: the last heading whose top is above the "you are here" line.
    useEffect(() => {
        const container = scrollRef.current;
        if (!editor || !container) return;

        const updateActive = () => {
            const start = performance.now(); // TEMP: phase 1 timing
            const line =
                container.getBoundingClientRect().top +
                container.clientHeight * ACTIVE_LINE_RATIO;
            let activeId: string | null = null;
            for (const heading of store.get(outlineHeadingsAtom)) {
                const element = container.querySelector(
                    `[data-id="${CSS.escape(heading.blockId)}"]`,
                );
                if (!element) continue; // e.g. inside a collapsed toggle
                if (element.getBoundingClientRect().top > line) break;
                activeId = heading.blockId;
            }
            store.set(activeHeadingIdAtom, activeId);
            console.log(
                `[outline] scroll-spy ${(performance.now() - start).toFixed(2)}ms, active ${activeId ?? "none"}`,
            ); // TEMP: phase 1 timing
        };

        let frame = 0; // pending animation frame, so a burst of scroll events measures once
        const scheduleUpdate = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(updateActive);
        };

        updateActive();
        container.addEventListener("scroll", scheduleUpdate, { passive: true });
        const resizeObserver = new ResizeObserver(scheduleUpdate); // a pinned panel or window resize reflows the text
        resizeObserver.observe(container);
        const unsubscribeHeadings = store.sub(
            outlineHeadingsAtom,
            scheduleUpdate,
        ); // an edit can move headings or change which exist

        return () => {
            cancelAnimationFrame(frame);
            container.removeEventListener("scroll", scheduleUpdate);
            resizeObserver.disconnect();
            unsubscribeHeadings();
            store.set(activeHeadingIdAtom, null);
        };
    }, [editor, scrollRef, store]);
};

export default useOutline;
