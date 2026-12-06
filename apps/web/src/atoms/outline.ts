import { atom } from "jotai";
import { openDocumentTitleAtom } from "@/atoms/document";

/** One row of the document outline. */
export type OutlineHeading = {
    blockId: string; // BlockNote block id, also the `data-id` the block carries in the DOM
    text: string; // plain text of the heading
    level: number; // 0 = the document title, 1–6 = H1–H6
};

/** blockId of the outline's first entry, the document title, which is not a block. */
export const TITLE_ENTRY_ID = "title";

/** The outline is hidden for a document with fewer headings than this. */
export const MIN_OUTLINE_HEADINGS = 3;

/** The open document's headings in document order (title not included). Written only by `useOutline`. */
export const outlineHeadingsAtom = atom<OutlineHeading[]>([]);

/** blockId of the current section, or null above the first heading. Written only by `useOutline`. */
export const activeHeadingIdAtom = atom<string | null>(null);

/** The full outline: the document title as level 0, then the headings. Read by every outline surface. */
export const outlineEntriesAtom = atom<OutlineHeading[]>((get) => [
    {
        blockId: TITLE_ENTRY_ID,
        text: get(openDocumentTitleAtom) || "Untitled",
        level: 0,
    },
    ...get(outlineHeadingsAtom),
]);

/** Text of the current section for the header breadcrumb, or null above the first heading or when the outline is hidden. */
export const activeSectionTextAtom = atom<string | null>((get) => {
    const headings = get(outlineHeadingsAtom);
    if (headings.length < MIN_OUTLINE_HEADINGS) return null;
    const activeId = get(activeHeadingIdAtom);
    return headings.find((h) => h.blockId === activeId)?.text ?? null;
});
