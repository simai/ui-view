// The names of saved views, for sf-view and the table's window «Сохранить».

// How long a name with a number may be. No host says its own limit in `limits`;
// a longer name is cut before the number, and a host that takes less refuses it.
const LONGEST = 100;

export const viewName = (view) => String(view?.label ?? view?.name ?? view?.key ?? "");

/** One name, as a host reads them: the letter case and the spaces around it do not tell two apart. */
export const sameViewName = (one, other) => String(one).trim().toLowerCase() === String(other).trim().toLowerCase();

/** The name itself, else with the first number free: «Мои сделки», «Мои сделки 2», «Мои сделки 3». taken: the views that have the ones before it. */
export function freeViewName(name, views) {
    const taken = [];
    for (let number = 1; ; number += 1) {
        const end = number === 1 ? "" : ` ${number}`;
        const label = end ? `${[...String(name).trim()].slice(0, LONGEST - end.length).join("").trimEnd()}${end}` : String(name);
        const holding = views.filter((view) => sameViewName(viewName(view), label));
        if (!holding.length) return {label, taken};
        taken.push(...holding);
    }
}
