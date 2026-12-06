import { TITLE_ENTRY_ID } from "@/atoms/outline";
import type { EditorInstance } from "@/features/editor/lib/checkpointDiffUtils";
import scrollToHeading from "./scrollToHeading";

/**
 * The keyboard version of a jump: scrolls to the heading, then puts the text
 * cursor at the end of it and focuses the editor, so typing carries on there.
 * The title entry only scrolls, since it isn't a block.
 * @param editor - the live editor, or null until the document has loaded
 * @param container - the editor's scroll container
 * @param blockId - the heading's block id, or TITLE_ENTRY_ID
 */
const jumpToHeadingAndEdit = (
    editor: EditorInstance | null,
    container: HTMLElement,
    blockId: string,
) => {
    if (editor && blockId !== TITLE_ENTRY_ID && editor.getBlock(blockId)) {
        editor.setTextCursorPosition(blockId, "end");
        editor.focus();
    }
    scrollToHeading(container, blockId);
};

export default jumpToHeadingAndEdit;
