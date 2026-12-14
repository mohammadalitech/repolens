const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const appSource = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const start = appSource.indexOf("function parseRepository(value) {");
const end = appSource.indexOf("\nasync function github", start);
assert.notEqual(start, -1, "parseRepository must exist in app.js");
assert.notEqual(end, -1, "parseRepository must end before github()");
const sandbox = { URL };
vm.runInNewContext(appSource.slice(start, end) + "\nthis.parseRepository = parseRepository;", sandbox);
const parseRepository = sandbox.parseRepository;

test("accepts owner/repository input", () => {
  assert.deepEqual({ ...parseRepository("vercel/next.js") }, { owner: "vercel", repo: "next.js" });
});

test("accepts standard GitHub URLs with trailing slash", () => {
  assert.deepEqual({ ...parseRepository("https://github.com/facebook/react/") }, { owner: "facebook", repo: "react" });
});

test("accepts www GitHub URLs and .git suffix", () => {
  assert.deepEqual({ ...parseRepository("www.github.com/microsoft/vscode.git") }, { owner: "microsoft", repo: "vscode" });
});

test("rejects non-GitHub hosts", () => {
  assert.throws(() => parseRepository("https://example.com/owner/repo"), /github.com/);
});

test("rejects nested paths and malformed repository names", () => {
  assert.throws(() => parseRepository("owner/repo/issues"), /valid GitHub URL/);
  assert.throws(() => parseRepository("not a repository"), /valid GitHub URL/);
});

test("HTML contains all primary dashboard targets used by the app", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  for (const id of ["search-form", "repo-input", "analyze-btn", "results", "empty-state", "error-message", "stat-stars", "stat-forks", "stat-issues", "stat-watchers", "language-content", "insights-content", "files-content", "commits-content", "contributors-content", "details-content"]) {
    assert.match(html, new RegExp('id="' + id + '"'), "Missing HTML element: " + id);
  }
});
