import type { OutlineHeading } from "@/atoms/outline";

/**
 * The outline entries whose text contains the query, ignoring case, in
 * document order. A blank query matches everything.
 * @param entries - the full outline
 * @param query - what the user typed
 */
export const filterOutline = (entries: OutlineHeading[], query: string) => {
    const needle = query.trim().toLowerCase();
    if (needle === "") return entries;
    const matches: OutlineHeading[] = [];
    for (const entry of entries) {
        if (entry.text.toLowerCase().includes(needle)) matches.push(entry);
    }
    return matches;
};

/**
 * Cuts a heading's text into runs that do or don't match the query, so the
 * matched runs can be highlighted.
 * @param text - the heading text
 * @param query - what the user typed
 */
export const splitByQuery = (text: string, query: string) => {
    const needle = query.trim().toLowerCase();
    if (needle === "") return [{ text, isMatch: false }];
    const lowerText = text.toLowerCase();
    const parts: { text: string; isMatch: boolean }[] = [];
    let from = 0;
    while (from < text.length) {
        const at = lowerText.indexOf(needle, from);
        if (at === -1) break;
        if (at > from)
            parts.push({ text: text.slice(from, at), isMatch: false });
        parts.push({ text: text.slice(at, at + needle.length), isMatch: true });
        from = at + needle.length;
    }
    if (from < text.length)
        parts.push({ text: text.slice(from), isMatch: false });
    return parts;
};
