import { describe, expect, it } from "vitest";
import { composeVietnamese, findShortcutHints } from "./vietnamese-composer.ts";

const type = (keys: string): string => Array.from(keys).reduce((text, key) => composeVietnamese(text, key).text, "");

const COMPOSES = "composes %s as %s";

describe("Vietnamese Telex tone marks", () => {
    it.each([
        ["as", "á"],
        ["af", "à"],
        ["ar", "ả"],
        ["ax", "ã"],
        ["aj", "ạ"],
        ["asz", "a"],
        ["AS", "Á"],
        ["AF", "À"],
        ["AR", "Ả"],
        ["AX", "Ã"],
        ["AJ", "Ạ"],
        ["ASZ", "A"],
    ])(COMPOSES, (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });

    it.each([
        ["es", "é"],
        ["if", "ì"],
        ["or", "ỏ"],
        ["ux", "ũ"],
        ["yj", "ỵ"],
        ["aas", "ấ"],
        ["awf", "ằ"],
        ["eer", "ể"],
        ["oox", "ỗ"],
        ["owj", "ợ"],
        ["uws", "ứ"],
    ])("marks every vowel: %s gives %s", (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });

    it("replaces one tone with another", () => {
        expect(type("asf")).toBe("à");
    });

    it("types tone letters literally when there is no vowel", () => {
        expect(type("s")).toBe("s");
        expect(type("f")).toBe("f");
        expect(type("r")).toBe("r");
        expect(type("x")).toBe("x");
        expect(type("j")).toBe("j");
        expect(type("xz")).toBe("xz");
    });
});

describe("Vietnamese Telex modified letters", () => {
    it.each([
        ["aa", "â"],
        ["ee", "ê"],
        ["oo", "ô"],
        ["aw", "ă"],
        ["ow", "ơ"],
        ["uw", "ư"],
        ["dd", "đ"],
        ["AA", "Â"],
        ["EE", "Ê"],
        ["OO", "Ô"],
        ["AW", "Ă"],
        ["OW", "Ơ"],
        ["UW", "Ư"],
        ["DD", "Đ"],
    ])(COMPOSES, (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });

    it.each([
        ["uow", "ươ"],
        ["dduowcj", "được"],
        ["nguowif", "người"],
        ["nguoiwf", "người"],
        ["muaw", "mưa"],
        ["luuw", "lưu"],
        ["quow", "quơ"],
    ])("handles vowel pairs: %s gives %s", (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});

describe("Vietnamese Telex plain w", () => {
    it.each([
        ["w", "w"],
        ["W", "W"],
        ["ww", "ww"],
        ["www", "www"],
        ["xin w", "xin w"],
        ["wa", "wa"],
        ["tw", "tw"],
        ["TW", "TW"],
        ["tww", "tww"],
    ])("types %s as %s", (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});

describe("Vietnamese Telex invalid vowel combinations", () => {
    it.each([
        ["hieeur", "w", "hiểuw"],
        ["yeeu", "w", "yêuw"],
        ["keeu", "w", "kêuw"],
        ["ddaau", "w", "đâuw"],
        ["tai", "w", "taiw"],
        ["toan", "w", "toanw"],
        ["ie", "w", "iew"],
        ["ao", "o", "aoo"],
        ["oa", "a", "oaa"],
    ])("does not modify or highlight: %s then %s gives %s", (typed, key, expected) => {
        expect(type(typed + key)).toBe(expected);
        expect(findShortcutHints(type(typed)).has(key)).toBe(false);
    });

    it.each([
        ["giuwx", "giữ"],
        ["hoawcj", "hoặc"],
        ["uoiw", "ươi"],
        ["ruowuj", "rượu"],
        ["guiwr", "gửi"],
        ["nguyeenx", "nguyễn"],
        ["tuaans", "tuấn"],
        ["quawn", "quăn"],
    ])("still composes %s as %s", (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});

describe("Vietnamese Telex undo by repeating", () => {
    it.each([
        ["ass", "as"],
        ["aff", "af"],
        ["arr", "ar"],
        ["axx", "ax"],
        ["ajj", "aj"],
        ["aaa", "aa"],
        ["eee", "ee"],
        ["ooo", "oo"],
        ["ddd", "dd"],
        ["aww", "aw"],
        ["oww", "ow"],
        ["uww", "uw"],
        ["uoww", "uow"],
    ])("turns %s back into %s", (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});

describe("Vietnamese Telex tone placement", () => {
    it.each([
        ["hoaf", "hòa"],
        ["hoafn", "hoàn"],
        ["toans", "toán"],
        ["ngoaif", "ngoài"],
        ["quas", "quá"],
        ["gias", "giá"],
        ["gif", "gì"],
        ["tiesen", "tiến"],
    ])(COMPOSES, (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});

describe("Vietnamese Telex words", () => {
    it.each([
        ["caan", "cân"],
        ["ddeem", "đêm"],
        ["coof", "cồ"],
        ["awn", "ăn"],
        ["mow", "mơ"],
        ["tuw", "tư"],
        ["ddi", "đi"],
        ["Vieetj", "Việt"],
        ["DDAAUS", "ĐẤU"],
        ["Ddoox", "Đỗ"],
        ["xin chaof", "xin chào"],
    ])(COMPOSES, (keys, expected) => {
        expect(type(keys)).toBe(expected);
    });

    it("accepts tone marks typed with the layout's combining keys", () => {
        expect(composeVietnamese("a\u0301", "a").text).toBe("ấ");
    });

    it("leaves digits, punctuation and pasted text alone", () => {
        expect(composeVietnamese("a", "1").text).toBe("a1");
        expect(composeVietnamese("a", "sa").text).toBe("asa");
    });
});

describe("Vietnamese Telex hints", () => {
    it.each([
        ["", ""],
        ["a ", ""],
        ["n", ""],
        ["w", ""],
        ["a", "afjrswx"],
        ["d", "d"],
        ["as", "afjrwxz"],
        ["toan", "fjrsx"],
        ["uo", "fjorswx"],
    ])("suggests shortcut keys after %j: %j", (typed, expected) => {
        expect(Array.from(findShortcutHints(type(typed)).keys()).join("")).toBe(expected);
    });

    it.each([
        ["a", { a: "â", w: "ă", s: "á", f: "à", r: "ả", x: "ã", j: "ạ" }],
        ["d", { d: "đ" }],
        ["uo", { o: "ô", w: "ươ", s: "ú", f: "ù", r: "ủ", x: "ũ", j: "ụ" }],
    ])("previews the letters each key would produce after %j", (typed, expected) => {
        expect(Object.fromEntries(findShortcutHints(type(typed)))).toEqual(expected);
    });

    it("previews only the letter that changes", () => {
        expect(findShortcutHints("toan").get("s")).toBe("á");
        expect(findShortcutHints("toán").get("z")).toBe("a");
    });

    it("previews a capital while shifted", () => {
        expect(findShortcutHints("D", true).get("d")).toBe("Đ");
    });
});

describe("Vietnamese Telex allowed vowel combinations", () => {
    it.each([
        ["â", "caan", "cân"],
        ["ê", "ddeem", "đêm"],
        ["ô", "coof", "cồ"],
        ["iê", "tieens", "tiến"],
        ["yê", "yeen", "yên"],
        ["uâ", "tuaan", "tuân"],
        ["uê", "thuee", "thuê"],
        ["uô", "muoons", "muốn"],
        ["uyê", "chuyeenj", "chuyện"],
    ])("adds a circumflex in %s: %s gives %s", (_vowels, keys, expected) => {
        expect(type(keys)).toBe(expected);
    });

    it.each([
        ["ă", "awn", "ăn"],
        ["oă", "xoawn", "xoăn"],
        ["ơ", "mow", "mơ"],
        ["ơi", "mowis", "mới"],
        ["ư", "tuw", "tư"],
        ["ưa", "muaw", "mưa"],
        ["ưi", "cuiwr", "cửi"],
        ["ưu", "cuuws", "cứu"],
        ["ươ", "nuowcs", "nước"],
        ["ươi", "cuoiwf", "cười"],
        ["ươu", "huowu", "hươu"],
    ])("adds a horn or breve in %s: %s gives %s", (_vowels, keys, expected) => {
        expect(type(keys)).toBe(expected);
    });
});
