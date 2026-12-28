// Project SUMV, version 0.6.0. Change CHG-SUMV-20261228-001. Test helper only (not part of the app): runs sw.js with a
// made-up network and cache store, so its offline and update rules are checked without a browser.
const assert = require("node:assert/strict");
const vm = require("vm");
const BASE = "https://app.test/";

const constant = (src, name) => vm.runInNewContext(src + "\n" + name + ";", { self: { addEventListener() {} }, URL, Set });

function run(src) {
  const handlers = {}, stores = new Map(), net = { down: false, body: "v1" };
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { put: async (u, r) => { m.set(u, r); }, match: async u => m.has(u) ? m.get(u).clone() : undefined };
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async name => stores.delete(name) };
  const fetch = async req => {
    if (net.down) throw new TypeError("offline");
    return new Response(net.body + " " + (typeof req === "string" ? req : req.url).slice(BASE.length));
  };
  const self = { registration: { scope: BASE }, addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  vm.runInNewContext(src, { self, caches, fetch, URL, Response, Set, Promise, setTimeout, clearTimeout });
  const step = async type => { let p; handlers[type]({ waitUntil: x => { p = x; } }); await p; };
  // the answer the worker gives, or null when it leaves the request to the browser
  const ask = async (path, opts = {}) => {
    let p = null;
    handlers.fetch({ request: { method: opts.method || "GET", url: path.startsWith("http") ? path : BASE + path, mode: opts.mode || "no-cors" }, clientId: "c", resultingClientId: "c", respondWith: x => { p = x; } });
    return p ? (await p).text() : null;
  };
  return { net, stores, step, ask };
}

async function behaves(src, prefix) {
  const shell = constant(src, "SHELL");
  const w = run(src);
  w.stores.set(prefix + "app-old", new Map());
  w.stores.set("someone-else", new Map());
  await w.step("install");
  await w.step("activate");
  const cache = prefix + "app-" + constant(src, "VERSION");
  assert.equal(w.stores.get(cache).size, shell.length, "every file is kept at install");
  assert.equal(w.stores.has(prefix + "app-old"), false, "the old version's cache is deleted");
  assert.equal(w.stores.has("someone-else"), true);
  w.net.body = "v2";
  assert.equal(await w.ask("", { mode: "navigate" }), "v2 ", "online: the page comes from the network");
  assert.equal(await w.ask("app.js"), "v2 app.js", "online: files come from the network");
  assert.equal(await w.ask("version.json"), "v2 version.json");
  w.net.down = true;
  assert.equal(await w.ask("", { mode: "navigate" }), "v1 index.html", "offline: the kept page");
  assert.equal(await w.ask("?from=home", { mode: "navigate" }), "v1 index.html");
  for (const f of shell) assert.equal(await w.ask(f), "v1 " + f, "offline: " + f);
  w.net.down = false;
  assert.equal(await w.ask("app.js"), "v1 app.js", "a page opened from the kept copy takes its files from it too");
  assert.equal(await w.ask("https://elsewhere.test/x.js"), null);
  assert.equal(await w.ask("app.js", { method: "POST" }), null);
  assert.equal(await w.ask("not-a-file.js"), null);
}
module.exports = { constant, run, behaves };
