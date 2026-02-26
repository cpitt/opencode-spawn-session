import { describe, expect, it } from "bun:test";
import { buildPromptText, generateTitle } from "./utils.js";

describe("buildPromptText", () => {
  it("returns task when context is undefined", () => {
    expect(buildPromptText("Do the thing")).toBe("Do the thing");
  });

  it("wraps context and appends task when context is provided", () => {
    const result = buildPromptText("Do the thing", "Here is context");
    expect(result).toBe(
      "<context>\nHere is context\n</context>\n\nDo the thing",
    );
  });

  it("treats empty string context as no context", () => {
    expect(buildPromptText("Do the thing", "")).toBe("Do the thing");
  });

  it("preserves multiline context and task", () => {
    const context = "Line one\nLine two";
    const task = "Task line one\nTask line two";
    const result = buildPromptText(task, context);
    expect(result).toBe(
      "<context>\nLine one\nLine two\n</context>\n\nTask line one\nTask line two",
    );
  });
});

describe("generateTitle", () => {
  it("returns the first line when short", () => {
    expect(generateTitle("Short title")).toBe("Short title");
  });

  it("uses only the first line for multi-line tasks", () => {
    const task = "First line\nSecond line";
    expect(generateTitle(task)).toBe("First line");
  });

  it("truncates long first line to 60 characters", () => {
    const longLine = "a".repeat(80);
    const expected = `${"a".repeat(57)}...`;
    expect(generateTitle(longLine)).toBe(expected);
  });

  it("returns empty string when task is empty", () => {
    expect(generateTitle("")).toBe("");
  });
});
