import { TITLE_ENTRY_ID } from "@/atoms/outline";

/** How far down the editor viewport (as a fraction of its height) the "you are here" line sits. */
export const ACTIVE_LINE_RATIO = 0.25;

/**
 * Scrolls the editor so a heading lands just above the "you are here" line,
 * which makes it the current section once the scroll settles. The title
 * entry scrolls to the top of the page.
 * @param container - the editor's scroll container
 * @param blockId - the heading's block id, or TITLE_ENTRY_ID
 */
const scrollToHeading = (container: HTMLElement, blockId: string) => {
    if (blockId === TITLE_ENTRY_ID) {
        container.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }
    const heading = container.querySelector(
        `[data-id="${CSS.escape(blockId)}"]`,
    );
    if (!heading) return;
    const headingTop =
        heading.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop; // heading's offset from the top of the scrollable content
    container.scrollTo({
        top: headingTop - container.clientHeight * ACTIVE_LINE_RATIO + 2, // 2px above the line, so it counts as passed
        behavior: "smooth",
    });
};

export default scrollToHeading;
