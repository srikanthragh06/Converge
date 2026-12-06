import type { OutlineHeading } from "@/atoms/outline";
import type { DocBlock } from "@/features/editor/lib/checkpointDiffUtils";

/**
 * Walks a block tree and returns every non-empty heading in document order.
 * Nested blocks (toggles, lists, quotes) are searched too.
 * @param blocks - blocks to search, e.g. `editor.document`
 * @param found - accumulator for the recursive calls
 */
const collectHeadings = (
    blocks: DocBlock[],
    found: OutlineHeading[] = [],
): OutlineHeading[] => {
    for (const block of blocks) {
        if (block.type === "heading") {
            let text = "";
            for (const item of block.content) {
                if (item.type === "text") text += item.text;
                else for (const part of item.content) text += part.text; // a link wraps styled text
            }
            // A heading with no text yet (just created) would show as a blank row.
            if (text.trim() !== "") {
                found.push({
                    blockId: block.id,
                    text,
                    level: block.props.level,
                });
            }
        }
        collectHeadings(block.children, found);
    }
    return found;
};

export default collectHeadings;
