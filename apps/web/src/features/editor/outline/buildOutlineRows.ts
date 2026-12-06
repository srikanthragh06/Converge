import type { OutlineHeading } from "@/atoms/outline";

/** One visible line of the outline list. */
export type OutlineRow = {
    heading: OutlineHeading;
    depth: number; // indent steps, 0 to MAX_INDENT
    hasChildren: boolean; // whether a ▾ / ▸ toggle is shown
    isCollapsed: boolean; // whether its children are hidden
};

const MAX_INDENT = 3; // deepest visual indent, in steps

/**
 * Turns the flat outline into the rows that are currently visible. A heading
 * is the child of the closest earlier heading with a lower level; the title
 * entry (level 0) is never a parent. Every heading with children starts
 * collapsed, except those on the path to the current section, which are open
 * so the current section is always visible. `expansionOverrides` wins over
 * that default for the headings the user opened or closed themselves.
 * @param entries - the outline in document order, title first
 * @param activeId - block id of the current section
 * @param expansionOverrides - per heading, whether the user left it open (true) or closed (false)
 */
const buildOutlineRows = (
    entries: OutlineHeading[],
    activeId: string,
    expansionOverrides: Record<string, boolean>,
): OutlineRow[] => {
    const nodes: {
        heading: OutlineHeading;
        parent: number; // index of the parent in nodes, or -1
        depth: number;
        hasChildren: boolean;
        isOnActivePath: boolean; // whether the current section is somewhere below this heading
        isCollapsed: boolean;
    }[] = [];
    const openAncestors: number[] = []; // indexes of the headings the next one may nest under

    for (const heading of entries) {
        if (heading.level === 0) {
            nodes.push({
                heading,
                parent: -1,
                depth: 0,
                hasChildren: false,
                isOnActivePath: false,
                isCollapsed: false,
            });
            continue;
        }
        while (
            openAncestors.length > 0 &&
            nodes[openAncestors[openAncestors.length - 1]].heading.level >=
                heading.level
        ) {
            openAncestors.pop();
        }
        const parent =
            openAncestors.length > 0
                ? openAncestors[openAncestors.length - 1]
                : -1;
        if (parent !== -1) nodes[parent].hasChildren = true;
        nodes.push({
            heading,
            parent,
            depth: Math.min(openAncestors.length, MAX_INDENT),
            hasChildren: false,
            isOnActivePath: false,
            isCollapsed: false,
        });
        openAncestors.push(nodes.length - 1);
    }

    // Marks every ancestor of the current section.
    const activeIndex = nodes.findIndex(
        (node) => node.heading.blockId === activeId,
    );
    if (activeIndex !== -1) {
        let ancestor = nodes[activeIndex].parent;
        while (ancestor !== -1) {
            nodes[ancestor].isOnActivePath = true;
            ancestor = nodes[ancestor].parent;
        }
    }

    const rows: OutlineRow[] = [];
    const isVisible: boolean[] = [];
    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const isOpen =
            expansionOverrides[node.heading.blockId] ?? node.isOnActivePath;
        node.isCollapsed = node.hasChildren && !isOpen;
        isVisible[i] =
            node.parent === -1 ||
            (isVisible[node.parent] && !nodes[node.parent].isCollapsed);
        if (isVisible[i]) {
            rows.push({
                heading: node.heading,
                depth: node.depth,
                hasChildren: node.hasChildren,
                isCollapsed: node.isCollapsed,
            });
        }
    }
    return rows;
};

export default buildOutlineRows;
