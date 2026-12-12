/**
 * Node用 共有サンドボックスローダー
 * ブラウザ用アプリJS(分割ファイル)を vm コンテキストで実行し、
 * 指定した関数・定数をエクスポートする。
 *
 * 使い方:
 *   const { loadApp } = require("./sandbox_env");
 *   const e = loadApp("stems", "elements", "getYearPillar", "getDayPillar");
 *   const day = e.getDayPillar(new Date(1990, 5, 15));
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const APP_FILES = [
  "deep-dive-data.js", "sanmeigaku-data.js", "sanmeigaku-analysis.js", "fortune-analysis.js",
  "fortune-extra.js", "fortune-texts.js", "compat.js", "app.js",
];
const ALL_FILES = ["kanji-data.js", ...APP_FILES];

function mockElement() {
  return {
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {},
    classList: { add: () => {}, remove: () => {}, contains: () => false },
    setAttribute: () => {}, appendChild: () => {}, insertAdjacentHTML: () => {},
  };
}

function createSandbox() {
  const el = mockElement();
  return {
    document: {
      querySelector: () => el, querySelectorAll: () => [],
      getElementById: () => el, createElement: () => el,
      addEventListener: () => {},
      body: { classList: { add: () => {}, remove: () => {}, contains: () => false } },
    },
    window: { addEventListener: () => {}, localStorage: { getItem: () => null, setItem: () => {} } },
    console, Date, Math, parseInt, parseFloat, isNaN, Infinity,
    JSON, Set, Map, Object, Array, String, Number, Boolean, RegExp, Error,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
}

let _code = null;
function appCode() {
  if (!_code) {
    _code = ALL_FILES.map((f) => fs.readFileSync(path.join(__dirname, f), "utf-8")).join("\n");
  }
  return _code;
}

/**
 * アプリをサンドボックスで実行し、指定名をエクスポートする。
 * @param {...string} names エクスポートしたいグローバル名
 * @returns {Object} { 名前: 値 }
 */
function loadApp(...names) {
  const sb = createSandbox();
  vm.createContext(sb);
  vm.runInContext(appCode(), sb);
  vm.runInContext(`globalThis.__e = { ${names.join(", ")} };`, sb);
  return sb.__e;
}

module.exports = { loadApp, createSandbox, APP_FILES, ALL_FILES };
