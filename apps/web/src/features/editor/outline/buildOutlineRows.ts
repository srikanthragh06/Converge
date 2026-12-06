import type { OutlineHeading } from "@/atoms/outline";

/** One visible line of the outline list. */
export type OutlineRow = {
    heading: OutlineHeading;
    depth: number; // indent steps, 0 to MAX_INDENT
    hasChildren: boolean; // whether a ▾ / ▸ toggle is shown
    isCollapsed: boolean; // whether its children are hidden
};

const MAX_INDENT = 3; // deepest visual indent, in steps
const DEFAULT_COLLAPSED_LEVEL = 4; // children at this level or deeper (H4–H6) start collapsed

/**
 * Turns the flat outline into the rows that are currently visible. A heading
 * is the child of the closest earlier heading with a lower level; the title
 * entry (level 0) is never a parent. Children of H1–H3 start expanded and
 * children of H4+ start collapsed; `toggledIds` flips either default.
 * @param entries - the outline in document order, title first
 * @param toggledIds - headings the user expanded or collapsed from the default
 */
const buildOutlineRows = (
    entries: OutlineHeading[],
    toggledIds: Set<string>,
): OutlineRow[] => {
    const nodes: {
        heading: OutlineHeading;
        parent: number; // index of the parent in nodes, or -1
        depth: number;
        hasChildren: boolean;
        isCollapsed: boolean;
        firstChildLevel: number;
    }[] = [];
    const openAncestors: number[] = []; // indexes of the headings the next one may nest under

    for (const heading of entries) {
        if (heading.level === 0) {
            nodes.push({
                heading,
                parent: -1,
                depth: 0,
                hasChildren: false,
                isCollapsed: false,
                firstChildLevel: 0,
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
        if (parent !== -1 && !nodes[parent].hasChildren) {
            nodes[parent].hasChildren = true;
            nodes[parent].firstChildLevel = heading.level;
        }
        nodes.push({
            heading,
            parent,
            depth: Math.min(openAncestors.length, MAX_INDENT),
            hasChildren: false,
            isCollapsed: false,
            firstChildLevel: 0,
        });
        openAncestors.push(nodes.length - 1);
    }

    const rows: OutlineRow[] = [];
    const isVisible: boolean[] = [];
    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const startsCollapsed = node.firstChildLevel >= DEFAULT_COLLAPSED_LEVEL;
        node.isCollapsed =
            node.hasChildren &&
            startsCollapsed !== toggledIds.has(node.heading.blockId);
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
