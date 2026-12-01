import {formatDecimal} from './decimal.js';
import {formatPercent} from '../../view-common/field-decimal.js';

// Money and percent as a person reads them, from decimal strings, never a
// float: the currency's sign and minor units come from Intl, the digits from
// ./decimal.js. Pure, so the unit suite reads it without a browser.

const CURRENCY = new Map();
// FK-4: a field's currencyDisplay (the Framework's symbol / code / name) is
// how its currency is written; a field that names none keeps the narrow sign.
const CURRENCY_DISPLAYS = ['symbol', 'code', 'name'];
/** How a money field writes its currency: its own currencyDisplay, else the narrow sign. */
export function currencyDisplayOf(field) {
    return CURRENCY_DISPLAYS.includes(field?.currencyDisplay) ? field.currencyDisplay : 'narrowSymbol';
}

/** {sign, before, minor}: the sign a locale writes, whether before the amount, and the ISO 4217 minor units. */
export function currencyOf(code, locale, display = 'narrowSymbol') {
    const id = `${code}|${locale}|${display}`;
    if (!CURRENCY.has(id)) {
        let sign = code;
        let before = false;
        let minor = 2;
        try {
            const format = new Intl.NumberFormat(locale, {style: 'currency', currency: code, currencyDisplay: display});
            const parts = format.formatToParts(1);
            const at = parts.findIndex((part) => part.type === 'currency');
            sign = parts[at]?.value ?? code;
            before = at < parts.findIndex((part) => part.type === 'integer');
            minor = format.resolvedOptions().maximumFractionDigits;
        } catch {
            // A code Intl does not know keeps its letters and two minor digits.
        }
        CURRENCY.set(id, {sign, before, minor});
    }
    return CURRENCY.get(id);
}

/** An amount with its currency, as a person reads it: «1 500,50 ₽», «$1,500.50». */
export function formatMoney(amount, code, locale, display = 'narrowSymbol') {
    if (!code) return formatDecimal(amount, locale);
    const {sign, before, minor} = currencyOf(code, locale, display);
    const number = formatDecimal(amount, locale, {minFraction: minor});
    if (!number) return '';
    return before ? `${sign}${number}` : `${number} ${sign}`;
}

/** A money value as {amount, currency}; a field that fixes the currency takes a bare amount. */
export function moneyParts(value, fixed) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return {amount: value.amount ?? null, currency: fixed || (value.currency ?? null)};
    }
    if (value === null || typeof value === 'undefined' || value === '') return {amount: null, currency: fixed || null};
    return {amount: value, currency: fixed || null};
}

// The set writes a percent as the SIMAI Framework's renderer does (C203 (3),
// msg-e78f2e51): the page's decimal separator and one spelling in every
// language, «12,5 %», «12.5 %». It used to read the space from Intl and wrote
// «12.5%» in English beside the renderer's «12.5 %».
export function percentText(value, locale) {
    return formatPercent(value, locale);
}

