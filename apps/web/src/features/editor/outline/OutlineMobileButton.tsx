import { useState, type RefObject } from "react";
import { useAtomValue } from "jotai";
import { LuListTree } from "react-icons/lu";
import { isOutlineVisibleAtom } from "@/atoms/outline";
import BottomSheet from "@/components/ui/BottomSheet";
import OutlineList from "./OutlineList";
import scrollToHeading from "./scrollToHeading";

/**
 * The outline on a phone: an icon-only round button at the bottom centre of
 * the screen that opens an "On this page" bottom sheet with the same list as
 * the hover card. Choosing a heading closes the sheet and scrolls there.
 * Hidden from `sm` up (the minimap and pinned panel take over) and when the
 * document has no headings.
 * @param scrollRef - the editor's scroll container, scrolled when an entry is chosen
 */
const OutlineMobileButton = ({
    scrollRef,
}: {
    scrollRef: RefObject<HTMLDivElement | null>;
}) => {
    const isVisible = useAtomValue(isOutlineVisibleAtom);
    const [isOpen, setIsOpen] = useState(false); // whether the sheet is showing

    if (!isVisible) return null;

    /** Closes the sheet and scrolls the editor to the chosen entry. */
    const handleSelect = (blockId: string) => {
        setIsOpen(false);
        if (scrollRef.current) scrollToHeading(scrollRef.current, blockId);
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                aria-label="On this page"
                className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface-elevated text-fg-secondary shadow-lg shadow-shadow outline-none active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-gold/60 sm:hidden"
            >
                <LuListTree className="h-5 w-5" />
            </button>
            <BottomSheet
                open={isOpen}
                onClose={() => setIsOpen(false)}
                title="On this page"
                className="sm:hidden"
            >
                <OutlineList onSelect={handleSelect} />
            </BottomSheet>
        </>
    );
};

export default OutlineMobileButton;
