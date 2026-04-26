import { cn } from "./utils";

describe("cn", () => {
  it("クラス名を結合する", () => {
    expect(cn("text-sm", "font-bold")).toBe("text-sm font-bold");
  });

  it("Tailwind の競合クラスをマージする", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("falsy な値を無視する", () => {
    expect(cn("text-sm", false && "hidden", null, undefined)).toBe("text-sm");
  });
});
