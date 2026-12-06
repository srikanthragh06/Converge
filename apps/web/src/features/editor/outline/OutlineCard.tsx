import OutlineList from "./OutlineList";

/**
 * The expanded outline: a floating card over the right edge of the page,
 * with an "On this page" label above the list.
 * @param onSelect - called with the block id of the heading to jump to
 */
const OutlineCard = ({ onSelect }: { onSelect: (blockId: string) => void }) => (
    <nav
        aria-label="On this page"
        className="absolute right-4 top-4 flex max-h-[calc(100vh-9rem)] w-[264px] flex-col rounded-xl border border-line bg-surface-elevated p-2 shadow-2xl shadow-shadow"
    >
        <p className="px-3 pb-2 pt-2 text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
            On this page
        </p>
        <OutlineList onSelect={onSelect} />
    </nav>
);

export default OutlineCard;
