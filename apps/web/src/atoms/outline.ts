import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { openDocumentTitleAtom } from "@/atoms/document";

/** One row of the document outline. */
export type OutlineHeading = {
    blockId: string; // BlockNote block id, also the `data-id` the block carries in the DOM
    text: string; // plain text of the heading
    level: number; // 0 = the document title, 1–6 = H1–H6
};

/** blockId of the outline's first entry, the document title, which is not a block. */
export const TITLE_ENTRY_ID = "title";

/** The outline is hidden for a document with fewer headings than this: a document with none has nothing to navigate. */
export const MIN_OUTLINE_HEADINGS = 1;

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

/** Headings the user opened (true) or closed (false) themselves, by block id. They win over the default, where a heading is open only if the current section is below it. Kept here so it survives the hover card closing; reset per document by `useOutline`. */
export const outlineExpansionOverridesAtom = atom<Record<string, boolean>>({});

/** Whether the document has enough headings to show an outline at all. */
export const isOutlineVisibleAtom = atom(
    (get) => get(outlineHeadingsAtom).length >= MIN_OUTLINE_HEADINGS,
);

/** Text of the current section for the header breadcrumb, or null above the first heading or when the outline is hidden. */
export const activeSectionTextAtom = atom<string | null>((get) => {
    if (!get(isOutlineVisibleAtom)) return null;
    const headings = get(outlineHeadingsAtom);
    const activeId = get(activeHeadingIdAtom);
    return headings.find((h) => h.blockId === activeId)?.text ?? null;
});

/** Whether the outline is pinned as a column beside the page, remembered across visits. Read on init so the first render doesn't flash the minimap. */
export const outlinePinnedAtom = atomWithStorage(
    "converge-outline-pinned",
    false,
    undefined,
    { getOnInit: true },
);

/** Set by the outline shortcut: the pinned panel focuses its filter input, then clears this. */
export const outlineFilterFocusRequestAtom = atom(false);
