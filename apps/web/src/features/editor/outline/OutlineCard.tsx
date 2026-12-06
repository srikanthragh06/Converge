import { LuPin } from "react-icons/lu";
import Button from "@/components/ui/Button";
import Tooltip from "@/components/ui/Tooltip";
import OutlineList from "./OutlineList";
import { OUTLINE_SHORTCUT_LABEL } from "./useOutlineShortcut";

/**
 * The expanded outline: a floating card over the right edge of the page,
 * with an "On this page" label and a pin button above the list, and the
 * shortcut hint below it. Pinning is only offered from `xl` up, where the
 * pinned column fits.
 * @param onSelect - called with the block id of the heading to jump to
 * @param onActivate - called with the block id of the focused heading on ↵, for the keyboard jump
 * @param onPin - pins the outline as a column beside the page
 */
const OutlineCard = ({
    onSelect,
    onActivate,
    onPin,
}: {
    onSelect: (blockId: string) => void;
    onActivate: (blockId: string) => void;
    onPin: () => void;
}) => (
    <nav
        aria-label="On this page"
        className="absolute right-4 top-4 flex max-h-[calc(100vh-9rem)] w-[264px] flex-col rounded-xl border border-line bg-surface-elevated p-2 shadow-2xl shadow-shadow"
    >
        <div className="flex items-center justify-between px-3 pb-2 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                On this page
            </p>
            <Tooltip content="Pin outline" side="left">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={onPin}
                    aria-label="Pin outline"
                    className="hidden xl:inline-flex"
                >
                    <LuPin />
                </Button>
            </Tooltip>
        </div>
        <OutlineList onSelect={onSelect} onActivate={onActivate} />
        <div className="mx-1 mt-2 hidden items-center gap-1.5 border-t border-line-subtle px-2 pt-2 text-xs text-fg-muted xl:flex">
            <span>Pin &amp; filter</span>
            <kbd className="rounded border border-line-strong px-1.5 py-0.5 font-sans text-[11px] leading-none">
                {OUTLINE_SHORTCUT_LABEL}
            </kbd>
        </div>
    </nav>
);

export default OutlineCard;
