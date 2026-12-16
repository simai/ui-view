// The attempt of a save (simai.property-view-port 1.24.0; Larena T-039): one
// press of «Сохранить» or «Создать» is one attempt, named by 32 lowercase hex
// digits from the browser's random source and sent as `attempt` in the payload
// of record.create, record.save and group.save. The host may use it to answer a
// repeated request with what the first one did (an idempotency key), so a press
// again after a lost answer neither creates a second record nor is refused by
// the revision the first save already moved.
//
// The rule is about what the person sent, not about time:
//
//   - the same values sent again to the same place while the outcome is not
//     known (the host threw, answered unavailable, or the answer never came)
//     reuse the attempt;
//   - an answer that says what happened (applied, conflict, refused) ends the
//     attempt: the next press is a new one, even with the same values;
//   - any change of what is sent (a value, the place, the reason) is a new
//     attempt.
//
// The revision and a confirmation digest are not part of what identifies the
// attempt: a press again after a lost answer may come back through the host's
// confirmation, and the owner of the data still checks the revision. Plain
// functions and one small class, no rendering, so the unit test runs them
// without a DOM.

export const ATTEMPT_PATTERN = /^[0-9a-f]{32}$/u;

// The intents that carry an attempt.
export const ATTEMPT_INTENTS = Object.freeze(["record.create", "record.save", "group.save"]);

// The answers that say what happened. `unavailable`, a thrown host and an
// answer that never came leave the outcome unknown.
const SETTLED = new Set(["applied", "conflict", "refused"]);

export function newAttemptId(random = globalThis.crypto) {
    if (!random || typeof random.getRandomValues !== "function") {
        throw new TypeError("A save attempt needs crypto.getRandomValues");
    }
    const bytes = random.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Keys in a stable order, so {a, b} and {b, a} are the same values.
const stable = (value) => {
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
    }
    return value;
};

// What identifies a save: the intent and its payload without the revision, the
// confirmation and the attempt itself.
export function attemptFingerprint(intent, payload = {}) {
    const {revision: _revision, confirm: _confirm, attempt: _attempt, ...rest} = payload ?? {};
    return JSON.stringify([String(intent), stable(rest)]);
}

export class SaveAttempts {
    constructor({random = globalThis.crypto} = {}) {
        this.random = random;
        this.current = null;
    }

    // The attempt for this save: the open one when the same save is sent again,
    // else a new one.
    take(intent, payload) {
        const fingerprint = attemptFingerprint(intent, payload);
        if (this.current?.fingerprint === fingerprint) return this.current.id;
        this.current = {fingerprint, id: newAttemptId(this.random)};
        return this.current.id;
    }

    // The host's answer to the attempt `id`. Null (a late answer dropped) and
    // an answer that does not say what happened keep it open.
    settle(id, answer) {
        if (!this.current || this.current.id !== id) return;
        if (answer && SETTLED.has(answer.answer)) this.current = null;
    }

    forget() {
        this.current = null;
    }

    get open() {
        return this.current ? this.current.id : null;
    }
}
