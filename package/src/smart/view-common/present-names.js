// The former names a host may still write in its data, said as the Framework names them
// now, in one place: every field, option and condition passes here on its way to a
// Framework renderer, window or element. The host's own objects are never changed, and
// the answers to it keep its own words (view/js/head.js hostFilters). A host may send
// either name; the Framework drops the former ones in January 2027.
const OPERATORS = new Map(Object.entries({
    "not-empty": "not_empty", notEmpty: "not_empty", startsWith: "starts_with", "starts-with": "starts_with",
    "last-days": "last_days", "next-days": "next_days", notContains: "not_contains", "not-contains": "not_contains",
    "not-in": "not_in", ne: "neq", not_eq: "neq", "kind-in": "kind_in",
}));
const PERIODS = new Map([["today", "today"], ["week", "this-week"], ["month", "this-month"]]);
const DATES = ["date", "datetime", "period", "time"];
const NUMBERS = ["number", "integer", "percent", "money"];
const CONTROLS = {"single-select": "choice", "multi-select": "choices", "entity-single-select": "lookup", "entity-multi-select": "lookup"};
const STATUSES = ["info", "success", "warning", "error"];

const word = (name) => OPERATORS.get(name) ?? name;
const status = (name) => (name === "danger" || name === "critical" ? "error" : name);

/** A condition: {operator, value | values}. Of a yes-or-no field one value is a list of one. */
export function presentEntry(entry, field = null) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
    const {operator, value} = entry;
    if (PERIODS.has(operator)) return {...entry, operator: "period", value: PERIODS.get(operator)};
    if (field && typeOf(field) === "boolean" && !Array.isArray(entry.values)) {
        if (operator === "empty") return {operator: "in", values: [null]};
        if (operator === "eq" && typeof value === "boolean") return {operator: "in", values: [value]};
    }
    return OPERATORS.has(operator) ? {...entry, operator: word(operator)} : entry;
}

/** Whether the renderers a page has published know the present names: an early edition reads the former ones alone. */
export const pageKnows = () => globalThis.SF?.fieldRenderers?.NUMBER_FILTER_OPERATORS?.includes?.("not_empty") === true;
/** The page's date filter (SF.fieldRenderers.dateFilter), told the present names. */
export const presentDates = (api) => (pageKnows() ? {...api, normalizeEntry: (entry) => presentEntry(entry), isEmptyEntry: (entry) => api.isEmptyEntry(presentEntry(entry)),
    chipText: (field, entry, node) => api.chipText(presentFilter(field), presentEntry(entry, field), node)} : api);

/** A badge's colour by the word of the data: a status word is the status, any other the scheme. */
export function badgeColour(scheme, own = "") {
    const said = [own, scheme].map(status).find((one) => STATUSES.includes(one));
    return said ? {status: said} : {scheme};
}

/** The settings of an element a host names in a cell: a badge's status word goes as its status, which wins over a scheme. */
export function presentProps(type, props) {
    if (!/^(?:sf-)?badge$/u.test(type) || !props) return props;
    const {scheme, status: own, ...rest} = props;
    const {status: said} = badgeColour(scheme, own);
    return said ? {...rest, status: said} : props;
}

// An option's colour is `color`; a status word beside a scheme wins over it. Which of the former names was read, and which first, is
// the reader's: a badge read scheme before color, an editor swatch too.
const option = (names) => (one) => {
    if (!one || typeof one !== "object" || (one.scheme ?? one.swatch) === undefined && one.color !== "danger") return one;
    const color = one.scheme && STATUSES.includes(status(one.status)) ? status(one.status)
        : names.map((name) => one[name]).find((said) => said !== undefined && said !== null);
    return {...one, scheme: undefined, ...(color === undefined ? {} : {color: color === "danger" ? "error" : color})};
};
export const presentOption = option(["scheme", "color"]);
const EDITOR = option(["color", "scheme", "swatch"]);
const FILTER = option(["color", "scheme"]);

/**
 * How the colours of a field's options are drawn: true a badge, false a circle, undefined unsaid.
 * The word is the template's parameter badge. filter.optionRenderer is its former name, read until
 * 2027-01-31: from a server, a page, and the Framework's own palette for a host with rows of its own.
 */
export const optionBadge = (field) => field?.templateParams?.badge ?? field?.template?.params?.badge
    ?? {swatch: false, badge: true}[field?.filter?.optionRenderer];

const typeOf = (field) => {
    const {control} = field.filter ?? {};
    const type = field.propertyType || field.type || field.dataType;
    if (control === "date-range") return DATES.includes(type) ? type : "date";
    if (control === "range") return NUMBERS.includes(type) ? type : "number";
    return CONTROLS[control] ?? (control || type);
};

const list = (holder, read) => (Array.isArray(holder?.options) ? {...holder, options: holder.options.map(read)} : holder);
function named(field, read) {
    if (!field || typeof field !== "object") return field;
    const {filter, constraints} = field;
    const type = field.propertyType || field.type || field.dataType;
    return {...list(field, read), ...(type ? {propertyType: type} : {}), ...(filter ? {filter: list(filter, read)} : {}),
        ...(constraints ? {constraints: list(constraints, read)} : {})};
}
/** A field drawn in a cell or in a record. */
export const presentField = (field) => named(field, presentOption);
/** A field edited. */
export const presentEditor = (field) => named(field, EDITOR);

// The rows of a filter's list as they come: one wrapper per provider, which the window
// keeps its pages by.
const providers = new WeakMap();
const row = (look) => (one) => {
    const said = FILTER(one);
    return look !== "avatar-checkbox" || !said || typeof said !== "object" || said.avatar ? said
        : {...said, avatar: {image: said.imageUrl, text: said.avatarText || said.label || said.title}};
};
function pages(provider, read) {
    if (typeof provider !== "function") return provider;
    if (!providers.has(provider)) providers.set(provider, async (...asked) => {
        const answer = await provider(...asked);
        return Array.isArray(answer?.items) ? {...answer, items: answer.items.map(read)} : answer;
    });
    return providers.get(provider);
}

/**
 * A field of a filter. Its look (optionRenderer) is the template's parameter badge, its
 * control the property type. `control` stays beside it: a percent's slider has no present
 * name, and is drawn as long as the Framework has it.
 */
export function presentFilter(field) {
    const {filter} = field ?? {};
    if (!filter || typeof filter !== "object") return named(field, FILTER);
    const {optionRenderer: look, operators, defaultOperator} = filter;
    const read = row(look);
    const given = named(field, read);
    given.filter = {...given.filter};
    const badge = optionBadge(field);
    if (badge !== undefined) given.templateParams = {...field.templateParams, badge};
    if (filter.control) given.propertyType = typeOf(field);
    if (Array.isArray(operators)) given.filter.operators = [...new Set(operators.flatMap((name) => (PERIODS.has(name) ? ["period", "last_days", "next_days"] : word(name))))];
    if (defaultOperator) given.filter.defaultOperator = PERIODS.has(defaultOperator) ? `period:${PERIODS.get(defaultOperator)}` : word(defaultOperator);
    if (filter.provider) given.filter.provider = pages(filter.provider, read);
    return given;
}

/**
 * The Framework's filter control for a host of a plain object. What a text or a list
 * writes back is the operator it was given, letter by letter: there it stays the host's.
 */
export function presentFilterField(render, field, host) {
    const given = presentFilter(field);
    const said = [...DATES, ...NUMBERS].includes(typeOf(field));
    const read = row(field?.filter?.optionRenderer);
    if (!said && given?.filter?.defaultOperator) given.filter.defaultOperator = field.filter.defaultOperator;
    const {getFilterControlValue, getVisibleFilterOptions, getFilterOptionsProvider} = host;
    return render(given, {...host,
        ...(said ? {getFilterControlValue: (key) => presentEntry(getFilterControlValue(key))} : {}),
        ...(getVisibleFilterOptions ? {getVisibleFilterOptions: (one) => (getVisibleFilterOptions(one) ?? []).map(read)} : {}),
        ...(getFilterOptionsProvider ? {getFilterOptionsProvider: (one) => pages(getFilterOptionsProvider(one), read)} : {}),
    });
}
