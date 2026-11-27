import { describe, expect, it } from "vitest";

import { formatJst, jstLocalToUtcIso, jstLocalToUtcIsoOrNull, utcIsoToJstLocal } from "./datetime";

describe("datetime (JST 表示 / UTC 送信)", () => {
  it("JST の入力値を UTC の ISO にする(+9 時間)", () => {
    expect(jstLocalToUtcIso("2026-12-01T10:00")).toBe("2026-12-01T01:00:00.000Z");
  });

  it("日付をまたぐ: JST 08:00 は前日 UTC 23:00", () => {
    expect(jstLocalToUtcIso("2026-12-01T08:00")).toBe("2026-11-30T23:00:00.000Z");
  });

  it("UTC → JST の入力値 → UTC で往復しても変わらない", () => {
    const iso = "2026-11-30T23:00:00.000Z";
    expect(utcIsoToJstLocal(iso)).toBe("2026-12-01T08:00");
    expect(jstLocalToUtcIso(utcIsoToJstLocal(iso))).toBe(iso);
  });

  it("表示は JST に固定される", () => {
    expect(formatJst("2026-11-30T23:00:00.000Z", "yyyy/MM/dd HH:mm")).toBe("2026/12/01 08:00");
  });

  it("曜日は日本語で表示する", () => {
    expect(formatJst("2026-11-30T23:00:00.000Z", "M/d(E)")).toBe("12/1(火)");
  });

  it("空欄は null(任意の日時項目)", () => {
    expect(jstLocalToUtcIsoOrNull("")).toBeNull();
    expect(jstLocalToUtcIsoOrNull("2026-12-01T10:00")).toBe("2026-12-01T01:00:00.000Z");
  });
});
