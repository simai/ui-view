// A list field whose options are at an address (filter.optionsSource, type
// endpoint; docs/smart-table-guide.md): one request, read by one rule, for the
// table's filter and for the list head's window and words.

// The options of one page, and the selected values one request may name.
const PAGE = "50";
const PART = 100;

/** The address of a field's options, or "" where it has none. */
export function optionsAddress(field) {
    const source = field?.filter?.optionsSource;
    return field?.key && source?.type === "endpoint" && typeof source.url === "string" ? source.url.trim() : "";
}

const named = (items) => items.filter((item) => typeof item?.value === "string" && item.value
    && typeof item?.label === "string" && item.label).map(({value, label}) => ({value, label}));

/**
 * Asks an address for one page. An answer of another request, of another form
 * or from another origin throws.
 */
export async function askOptions(address, {sequence, selected = [], cursor = null, search = "", signal} = {}) {
    const here = globalThis.location;
    const url = new URL(address, here?.href);
    if (url.origin !== here?.origin) throw new TypeError("filter_options_cross_origin");
    url.searchParams.set("limit", PAGE);
    url.searchParams.set("sequence", String(sequence));
    if (cursor) url.searchParams.set("cursor", cursor);
    else url.searchParams.delete("cursor");
    if (search) url.searchParams.set("search", search);
    else url.searchParams.delete("search");
    url.searchParams.delete("selected_values[]");
    for (const value of selected) {
        if (typeof value === "string") url.searchParams.append("selected_values[]", value);
    }
    const response = await fetch(url, {credentials: "same-origin", signal, headers: {Accept: "application/json"}});
    const answer = await response.json().catch((error) => {
        if (error?.name === "AbortError") throw error;
        return null;
    });
    if (!response.ok || answer?.status !== "ok" || answer.sequence !== sequence
        || !Array.isArray(answer.items) || !Array.isArray(answer.selected)
        || (answer.next_cursor !== null && typeof answer.next_cursor !== "string")) {
        throw new TypeError("filter_options_answer_invalid");
    }
    return {items: named(answer.items), selected: named(answer.selected), nextCursor: answer.next_cursor, searchable: answer.searchable === true};
}

/**
 * The names the head's fields have learned from their addresses, and the pages
 * its window asks for. A name is asked for once when a condition is first
 * shown, and again when the window opens or the page's language changes; a
 * value a whole answer does not name is unavailable.
 */
export class OptionNames {
    // values(field): the values of the condition kept on it that the host's own
    // options do not name, as strings; language(): the page's;
    // said(): names have come; unavailable(): the word of a value with no name;
    // searchable(field, on): the window's search row.
    constructor({values, language, said, unavailable, searchable}) {
        this._values = values;
        this._language = language;
        this._said = said;
        this._unavailable = unavailable;
        this._searchable = searchable;
        this._fields = new Map();
    }

    clear() {
        for (const one of this._fields.values()) one.controller.abort();
        this._fields.clear();
    }

    /** Whether a field's options are at an address. */
    has(field) { return optionsAddress(field) !== ""; }

    name(field, value) { return this._known(field)?.names.get(value) ?? null; }

    unavailable(field, value) { return this._known(field)?.gone.has(value) === true; }

    searchable(field) { return this._known(field)?.searchable === true; }

    /** Asks for the names of the values shown that nobody has asked for yet. */
    want(field) {
        const values = this._values(field);
        if (!values.length) return;
        const one = this._of(field);
        const moved = this._moved(one, values);
        const ask = values.filter((value) => !one.asked.has(value) && (moved || (!one.names.has(value) && !one.gone.has(value))));
        if (ask.length) this._ask(one, ask);
    }

    /** The window's provider of a field, the same one while its address stands. */
    provider(field) {
        const one = this._of(field);
        one.provider ??= (query, request) => this._page(one, field, query, request);
        return one.provider;
    }

    // Whether the page has another language since the names were asked for: those
    // on screen stand until the answer, the others go.
    _moved(one, values) {
        const language = this._language();
        if (one.language === language) return false;
        one.language = language;
        for (const value of [...one.names.keys()]) if (!values.includes(value)) one.names.delete(value);
        one.asked.clear();
        return true;
    }

    _known(field) {
        const one = this._fields.get(field?.key);
        return one && one.address === optionsAddress(field) ? one : null;
    }

    _of(field) {
        let one = this._known(field);
        if (!one) {
            this._fields.get(field.key)?.controller.abort();
            one = {address: optionsAddress(field), names: new Map(), gone: new Set(), asked: new Set(), language: this._language(),
                sequence: 0, searchable: false, provider: null, controller: new AbortController()};
            this._fields.set(field.key, one);
        }
        return one;
    }

    async _ask(one, values) {
        for (const value of values) one.asked.add(value);
        const language = one.language;
        try {
            for (let at = 0; at < values.length; at += PART) {
                const selected = values.slice(at, at + PART);
                const answer = await askOptions(one.address, {sequence: ++one.sequence, selected, signal: one.controller.signal});
                if (one.controller.signal.aborted || one.language !== language) return;
                this._learn(one, answer, selected);
            }
        } catch {
            // The words stay as they are; the window asks again when it opens.
        }
    }

    _learn(one, answer, selected) {
        for (const {value, label} of [...answer.items, ...answer.selected]) {
            one.names.set(value, label);
            one.gone.delete(value);
        }
        const came = new Set([...answer.items, ...answer.selected].map((item) => item.value));
        for (const value of selected) {
            if (came.has(value)) continue;
            one.names.delete(value);
            one.gone.add(value);
        }
        one.searchable = answer.searchable;
        this._said();
    }

    async _page(one, field, query, {cursor = null, signal} = {}) {
        const search = one.searchable ? String(query ?? "").trim() : "";
        const kept = this._values(field);
        this._moved(one, kept);
        // Every request names the values chosen, those with no name first.
        const values = [...kept.filter((value) => !one.names.has(value)), ...kept.filter((value) => one.names.has(value))];
        const could = one.searchable;
        const language = one.language;
        const answer = await askOptions(one.address, {sequence: ++one.sequence, selected: values.slice(0, PART), cursor, search, signal});
        if (one.language === language) this._learn(one, answer, values.slice(0, PART));
        if (one.searchable !== could) this._searchable(field, one.searchable);
        const rest = values.slice(PART).filter((value) => !one.names.has(value));
        if (rest.length) this._ask(one, rest);
        if (cursor || search) return {items: answer.items, nextCursor: answer.nextCursor};
        // A chosen value of another page has its row in the first answer, and
        // one with no name too: the person can take it off.
        const rows = new Map([...answer.selected, ...answer.items].map((item) => [item.value, item]));
        for (const value of values.slice(0, PART)) if (!rows.has(value)) rows.set(value, {value, label: this._unavailable()});
        return {items: [...rows.values()], nextCursor: answer.nextCursor};
    }
}
