// Telex input for Vietnamese: https://github.com/occamist/keyboard-app/issues/25

export type VietnameseComposition = {
    text: string;
    cursorPos: number;
    isShortcut?: boolean;
};

type Letter = {
    base: string; // Letter with its vowel modifier but without tone, e.g. "â"
    tone: string; // Combining tone mark or ""
};

const TONE_KEYS: Record<string, string> = {
    s: "\u0301", // sắc
    f: "\u0300", // huyền
    r: "\u0309", // hỏi
    x: "\u0303", // ngã
    j: "\u0323", // nặng
};
const REMOVE_TONE_KEY = "z";
const TONES = new Set(Object.values(TONE_KEYS));

const CIRCUMFLEX: Record<string, string> = { a: "â", e: "ê", o: "ô" };
const HORN_OR_BREVE: Record<string, string> = { a: "ă", o: "ơ", u: "ư" };

const VOWELS = new Set("aăâeêioôơuưy");
const MODIFIED_VOWELS = new Set("ăâêôơư");

// Vowel combinations a shortcut may create, so that it never produces one like "êư"
const VOWELS_WITH_CIRCUMFLEX = new Set(["â", "ê", "ô", "iê", "yê", "uâ", "uê", "uô", "uyê"]);
const VOWELS_WITH_HORN_OR_BREVE = new Set(["ă", "oă", "ơ", "ơi", "ư", "ưa", "ưi", "ưu", "ươ", "ươi", "ươu"]);

const isUpperCase = (char: string): boolean => char !== char.toLowerCase();
const matchCase = (char: string, like: string): string => (isUpperCase(like) ? char.toUpperCase() : char);
const unmodified = (char: string): string => matchCase(char.toLowerCase().normalize("NFD")[0], char);
const isVowel = (letter: Letter): boolean => VOWELS.has(letter.base.toLowerCase());

const parseWord = (word: string): Letter[] =>
    (word.normalize("NFD").match(/\P{M}\p{M}*/gu) ?? []).map((cluster) => {
        const marks = Array.from(cluster);
        return {
            base: marks
                .filter((mark) => !TONES.has(mark))
                .join("")
                .normalize("NFC"),
            tone: marks.find((mark) => TONES.has(mark)) ?? "",
        };
    });

const serializeWord = (letters: Letter[]): string =>
    letters
        .map(({ base, tone }) => base + tone)
        .join("")
        .normalize("NFC");

// Indices [start, end) of the last group of vowels in the word
const findVowelGroup = (letters: Letter[]): [number, number] | null => {
    let end = letters.length;
    while (end > 0 && !isVowel(letters[end - 1])) end--;
    if (end === 0) return null;

    let start = end - 1;
    while (start > 0 && isVowel(letters[start - 1])) start--;

    // The "u" in "qu" and the "i" in "gi" belong to the initial consonant
    const previous = letters[start - 1]?.base.toLowerCase();
    const first = letters[start].base.toLowerCase();
    if (end - start > 1 && ((previous === "q" && first === "u") || (previous === "g" && first === "i"))) {
        start++;
    }

    return [start, end];
};

const findToneIndex = (letters: Letter[]): number => {
    const group = findVowelGroup(letters);
    if (!group) return -1;
    const [start, end] = group;

    for (let i = end - 1; i >= start; i--) {
        if (MODIFIED_VOWELS.has(letters[i].base.toLowerCase())) return i;
    }

    const length = end - start;
    if (length === 1) return start;
    if (end < letters.length) return end - 1; // followed by a consonant: toán
    if (length === 2) return start; // open syllable: hòa
    return start + 1; // three vowels: ngoài
};

const endsWithVowels = (letters: Letter[], allowed: Set<string>): boolean => {
    const group = findVowelGroup(letters);
    if (!group) return false;
    const vowels = letters.slice(...group).map((letter) => letter.base.toLowerCase());
    return allowed.has(vowels.join(""));
};

// Move the tone mark to where it belongs after the word has changed
const repositionTone = (letters: Letter[]): void => {
    const toned = letters.filter((letter) => letter.tone);
    if (toned.length !== 1) return;

    const index = findToneIndex(letters);
    if (index === -1) return;

    const { tone } = toned[0];
    toned[0].tone = "";
    letters[index].tone = tone;
};

type Edit = { letters: Letter[]; isShortcut?: boolean };

const appendLetter = (letters: Letter[], char: string): Edit => {
    const next = [...letters, { base: char, tone: "" }];
    repositionTone(next);
    return { letters: next };
};

const applyTone = (letters: Letter[], char: string): Edit => {
    const key = char.toLowerCase();
    const tone = TONE_KEYS[key] ?? "";
    const current = letters.find((letter) => letter.tone)?.tone ?? "";
    const index = findToneIndex(letters);

    if (index === -1 || (key === REMOVE_TONE_KEY && !current)) {
        return appendLetter(letters, char);
    }

    const next = letters.map((letter) => ({ base: letter.base, tone: "" }));

    // Pressing the same tone key twice undoes the tone and types the letter
    if (tone && tone === current) {
        return { letters: [...next, { base: char, tone: "" }] };
    }

    next[index].tone = tone;
    return { letters: next, isShortcut: true };
};

// "aa", "ee", "oo" and "dd"
const applyDoubledLetter = (letters: Letter[], char: string): Edit => {
    const key = char.toLowerCase();
    const last = letters[letters.length - 1];
    const lastBase = last?.base.toLowerCase();
    const modified = key === "d" ? "đ" : CIRCUMFLEX[key];
    const head = letters.slice(0, -1);

    // Typing the letter a third time undoes the shortcut
    if (lastBase === modified) {
        return {
            letters: [...head, { base: matchCase(key, last.base), tone: last.tone }, { base: char, tone: "" }],
        };
    }

    if (lastBase !== key) return appendLetter(letters, char);

    const next = [...head, { base: matchCase(modified, last.base), tone: last.tone }];
    if (key !== "d" && !endsWithVowels(next, VOWELS_WITH_CIRCUMFLEX)) return appendLetter(letters, char);
    repositionTone(next);
    return { letters: next, isShortcut: true };
};

// Vowels that "w" turns into ă, ơ or ư
const findHornTargets = (letters: Letter[]): number[] => {
    const group = findVowelGroup(letters);
    if (!group || group[1] !== letters.length) return [];
    const [start, end] = group;
    const plain = letters.map((letter) => unmodified(letter.base).toLowerCase());

    for (let i = end - 2; i >= start; i--) {
        const pair = plain[i] + plain[i + 1];
        if (pair === "uo") return [i, i + 1]; // ươ
        if (pair === "ua" || pair === "uu") return [i]; // ưa, ưu
    }

    for (let i = end - 1; i >= start; i--) {
        if (plain[i] in HORN_OR_BREVE) return [i];
    }

    return [];
};

const applyW = (letters: Letter[], char: string): Edit => {
    const targets = findHornTargets(letters);
    const next = letters.map((letter) => ({ ...letter }));

    // "w" only modifies a vowel, on its own it stays a plain "w"
    if (targets.length === 0) return appendLetter(letters, char);

    let changed = false;
    for (const i of targets) {
        const plain = unmodified(next[i].base);
        const horn = matchCase(HORN_OR_BREVE[plain.toLowerCase()], plain);
        if (next[i].base !== horn) {
            next[i].base = horn;
            changed = true;
        }
    }

    // Typing "w" again undoes the shortcut
    if (!changed) {
        for (const i of targets) next[i].base = unmodified(next[i].base);
        next.push({ base: char, tone: "" });
        return { letters: next };
    }

    if (!endsWithVowels(next, VOWELS_WITH_HORN_OR_BREVE)) return appendLetter(letters, char);

    repositionTone(next);
    return { letters: next, isShortcut: true };
};

const applyKey = (letters: Letter[], char: string): Edit => {
    const key = char.toLowerCase();

    if (key in TONE_KEYS || key === REMOVE_TONE_KEY) return applyTone(letters, char);
    if (key in CIRCUMFLEX || key === "d") return applyDoubledLetter(letters, char);
    if (key === "w") return applyW(letters, char);
    return appendLetter(letters, char);
};

export function composeVietnamese(existingText: string, newChar: string): VietnameseComposition {
    // Only single Latin letters take part in Telex, not pasted text, digits or punctuation
    if (!/^[a-z]$/i.test(newChar)) {
        return { text: existingText + newChar, cursorPos: existingText.length + newChar.length };
    }

    const word = existingText.match(/[\p{L}\p{M}]*$/u)?.[0] ?? "";
    const { letters, isShortcut } = applyKey(parseWord(word), newChar);
    const text = existingText.slice(0, existingText.length - word.length) + serializeWord(letters);

    return { text, cursorPos: text.length, isShortcut };
}

// The part of "after" that differs from "before"
const findChange = (before: string, after: string): string => {
    let start = 0;
    while (start < before.length && before[start] === after[start]) start++;

    let end = 0;
    const limit = Math.min(before.length, after.length) - start;
    while (end < limit && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;

    return after.slice(start, after.length - end);
};

// Keys that would trigger a shortcut if typed next, each with the letters it would produce.
// Nothing is suggested before a word has started.
export function findShortcutHints(existingText: string, shifted = false): Map<string, string> {
    const hints = new Map<string, string>();
    if (!/\p{L}\p{M}*$/u.test(existingText)) return hints;

    for (const key of "abcdefghijklmnopqrstuvwxyz") {
        const typed = shifted ? key.toUpperCase() : key;
        const { text, isShortcut } = composeVietnamese(existingText, typed);
        if (isShortcut) hints.set(key, findChange(existingText.normalize("NFC"), text.normalize("NFC")));
    }

    return hints;
}
