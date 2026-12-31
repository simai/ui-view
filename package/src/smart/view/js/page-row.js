// What a page writes on its page row for the list. sf-pagination draws the page
// numbers alone; the sizes, the actions and «all N» are the list's own (SIMAI
// Framework journal, setting-pagination-band-to-view and
// value-pagination-footer-parts-to-view, removed after 2027-01-31).

/** A word written on the view, else on its page row. */
export const rowWord = (view, name) => view.getAttribute?.(name) || view.pagination?.getAttribute?.(name) || "";

/** A yes or no written on the page row, else `fallback`. */
export function rowFlag(row, name, fallback) {
    const value = row?.getAttribute?.(name) ?? null;
    return value === null ? fallback : /^(|1|true|yes|on)$/iu.test(value);
}

/** The whole numbers above zero of a list. */
export const sizesOf = (text) => String(text ?? "").split(/[\s,]+/u).map(Number).filter((size) => Number.isInteger(size) && size > 0);

/** The actions of the page row's markup: "archive:To archive|delete:Delete::danger,disabled". */
export function rowActions(row) {
    return String(row?.getAttribute?.("actions") ?? "").split("|").map((entry) => {
        const [named, flags = ""] = entry.split("::");
        const [id, ...text] = named.split(":");
        const says = flags.toLowerCase().split(",").map((flag) => flag.trim());
        return {id: id.trim(), text: text.join(":").trim(), disabled: says.includes("disabled"), danger: says.includes("danger")};
    }).filter((item) => item.id || item.text)
        .map((item, index) => ({...item, id: item.id || `action-${index + 1}`, text: item.text || item.id}));
}

/** The rows of the page on screen: the page size, or what is left on the last page of a known count. */
export function pageCount(row) {
    const size = row?.pageSize;
    if (!(size > 0)) return undefined;
    if (row.countKnown === false || row.totalExact === false) return size;
    return Math.max(0, Math.min(size, row.total - (row.current - 1) * size));
}
