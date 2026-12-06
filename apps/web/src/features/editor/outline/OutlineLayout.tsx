import type { ReactNode, RefObject } from "react";
import { useAtomValue } from "jotai";
import { isOutlineVisibleAtom, outlinePinnedAtom } from "@/atoms/outline";
import type { EditorInstance } from "@/features/editor/lib/checkpointDiffUtils";
import OutlinePanel from "./OutlinePanel";

/**
 * Lays out the editor page as a row: the page (header and editor) first, and
 * the pinned outline column after it when the outline is pinned, so the page
 * shifts left instead of being overlapped. The column also fills the height
 * beside the header.
 * @param scrollRef - the editor's scroll container, forwarded to the panel
 * @param editor - the live editor, forwarded to the panel
 * @param children - the page content
 */
const OutlineLayout = ({
    scrollRef,
    editor,
    children,
}: {
    scrollRef: RefObject<HTMLDivElement | null>;
    editor: EditorInstance | null;
    children: ReactNode;
}) => {
    const isPinned = useAtomValue(outlinePinnedAtom);
    const isVisible = useAtomValue(isOutlineVisibleAtom);

    return (
        <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">{children}</div>
            {isPinned && isVisible && (
                <OutlinePanel scrollRef={scrollRef} editor={editor} />
            )}
        </div>
    );
};

export default OutlineLayout;
