import { useEffect } from "react";
import { useStore } from "jotai";
import {
    isOutlineVisibleAtom,
    outlineFilterFocusRequestAtom,
    outlinePinnedAtom,
} from "@/atoms/outline";
import useDocumentId from "@/hooks/useDocumentId";
import { IS_APPLE } from "@/lib/utils";

/** How the outline shortcut is written in hints. Not Ctrl+O, which is the browser's "Open file". */
export const OUTLINE_SHORTCUT_LABEL = IS_APPLE ? "⌘⇧O" : "Ctrl Shift O";

/** Viewport width from which the outline can be pinned: Tailwind's `xl`. Below it the pinned column would leave the page too narrow beside the sidebar. */
export const PINNED_OUTLINE_MEDIA_QUERY = "(min-width: 1280px)";

/**
 * ⌘⇧O (Ctrl+Shift+O elsewhere) on an open document: pins the outline and
 * focuses its filter; pressed again while the filter has focus, it unpins.
 * Does nothing, and leaves the key to the browser, when no outline is shown
 * or the window is too narrow to pin it. Called from useAppShortcuts.
 */
const useOutlineShortcut = () => {
    const documentId = useDocumentId(); // the shortcut only exists on an open document
    const store = useStore(); // read and written from the key handler

    useEffect(() => {
        if (documentId === undefined) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            const isMod = IS_APPLE ? e.metaKey : e.ctrlKey;
            if (!isMod || !e.shiftKey || e.altKey) return;
            if (e.key.toLowerCase() !== "o") return;
            if (!store.get(isOutlineVisibleAtom)) return;
            if (!window.matchMedia(PINNED_OUTLINE_MEDIA_QUERY).matches) return;
            e.preventDefault();
            const isFilterFocused =
                document.activeElement?.hasAttribute("data-outline-filter") ??
                false;
            if (store.get(outlinePinnedAtom) && isFilterFocused) {
                store.set(outlinePinnedAtom, false);
                return;
            }
            store.set(outlinePinnedAtom, true);
            store.set(outlineFilterFocusRequestAtom, true);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [documentId, store]);
};

export default useOutlineShortcut;
