import { describe, expect, it } from "vitest";
import { loadLessons, parseLessonsDocument } from "./parseLessons";

const markdown = `
## Lesson: Joins
\`id: joins, track: sql, sample: blog.json\`

### Step 1: Join posts
Read posts with their authors.

\`\`\`sql starter
SELECT
FROM posts
\`\`\`

\`\`\`sql answer
SELECT posts.id
FROM posts
JOIN users ON users.id = posts.user_id
\`\`\`

\`\`\`check yaml
must_from: posts
must_join_to: users
\`\`\`
`;

describe("parseLessonsDocument", () => {
  it("reads the lesson meta, starter, answer, and check", () => {
    const lessons = parseLessonsDocument(markdown);
    expect(lessons).toHaveLength(1);
    expect(lessons[0]).toMatchObject({
      id: "joins",
      title: "Joins",
      meta: { id: "joins", track: "sql", sample: "blog.json" },
    });
    expect(lessons[0]?.steps[0]).toMatchObject({
      id: "joins-step-1",
      number: 1,
      title: "Join posts",
      starterSql: "SELECT\nFROM posts",
      check: { must_from: "posts", must_join_to: "users" },
      checkKind: "sql",
    });
    expect(lessons[0]?.steps[0]?.answerSql).toContain("JOIN users");
    expect(lessons[0]?.steps[0]?.promptMd).toContain("Read posts");
  });

  it("returns nothing for HTML or a document with no lessons", () => {
    expect(parseLessonsDocument("<!doctype html><html></html>")).toEqual([]);
    expect(parseLessonsDocument("# Notes\nNo lessons here.")).toEqual([]);
  });
});

describe("loadLessons", () => {
  it("falls back to the bundled curriculum when the network copy is unavailable", async () => {
    const loaded = await loadLessons(true);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.lessons.length).toBeGreaterThan(0);
    expect(loaded.lessons.some((lesson) => lesson.steps.length > 0)).toBe(true);
  });
});
