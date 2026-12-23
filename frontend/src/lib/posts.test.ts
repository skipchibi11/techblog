import { describe, expect, it } from "vitest";

import { articlesHref, parsePage } from "./posts";

describe("parsePage", () => {
  it("未指定なら 1 ページ目とする", () => {
    expect(parsePage(undefined)).toBe(1);
  });

  it("正の整数を受け付ける", () => {
    expect(parsePage("12")).toBe(12);
  });

  it.each(["0", "-1", "1.5", "abc", "", "01", "999999"])("不正な値 %j は null を返す", (value) => {
    expect(parsePage(value)).toBeNull();
  });

  it("複数指定は null を返す", () => {
    expect(parsePage(["1", "2"])).toBeNull();
  });
});

describe("articlesHref", () => {
  it("1 ページ目には page を付けない", () => {
    expect(articlesHref(1)).toBe("/articles");
    expect(articlesHref(2)).toBe("/articles?page=2");
  });
});
