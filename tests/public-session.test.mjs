// node --test --test-concurrency=1 tests/public-session.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { compileFunction } from "node:vm";
import mongoose from "mongoose";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);

// 直接加载应用的 TS/TSX。只提供测试环境变量、内存模型和本地组件，不加载 .env 或访问外网。
function load(file, modules = {}, env = {}) {
  const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    },
  });
  const run = compileFunction(outputText, ["exports", "require", "process", "fetch"], { filename: file });
  const exports = {};
  const resolve = (id) => modules[id] ?? require(id);
  run(exports, resolve, { env }, async () => ({ ok: false }));
  return exports;
}

const { isSessionStoreUnavailable } = load("providers/database/mongodb/connection.ts");
const products = load("lib/projects.ts");
const active = { _id: "fixture-id", name: "Fixture User", status: "active", role: "user", emailVerified: true };

function fixture() {
  const env = {
    NODE_ENV: "test", APP_URL: "http://127.0.0.1:3211", NEXT_PUBLIC_AUTH_URL: "http://127.0.0.1:3212",
    SESSION_COOKIE_NAME: "test_session", AUTH_SECRET: "s".repeat(32), MONGODB_URI: "mock",
  };
  const cookies = new Map([["test_session", { value: "old-cookie" }]]);
  const db = {
    connectMongo: async () => {},
    isSessionStoreUnavailable,
    hashToken: (secret, token) => secret + token,
    SessionModel: {
      findOne: async ({ tokenHash, expiresAt }) => {
        assert.equal(tokenHash, env.AUTH_SECRET + "old-cookie");
        assert.ok(expiresAt.$gt instanceof Date);
        return { userId: active._id };
      },
      deleteOne: async () => {},
    },
    UserModel: { findById: async () => active },
  };
  const modules = {
    "@/config/env": load("config/env.ts", {}, env),
    "@/providers/database/mongodb/connection": db,
    "@zmzai/db": db,
    "next/headers": { cookies: async () => cookies },
    "next/navigation": {
      redirect: (url) => { throw new Error(url); },
      usePathname: () => "/",
    },
    "next/link": "a",
    "@/lib/projects": products,
    "@/lib/i18n": { getLocale: async () => cookies.get("zmzai_lang")?.value ?? "zh" },
    "@zmzai/theme": { Logo: () => null },
    "@/app/workspace/workspace-client": { WorkspaceClient: ({ userName }) => "private:" + userName },
    "@/components/site-footer": { SiteFooter: () => null },
    "@/components/lang-toggle": { LangToggle: () => null },
    "@/components/task-story": { TaskStory: () => null },
    "./globals.css": {}, "./portal.css": {},
  };
  const session = load("providers/auth/session.ts", modules, env);
  modules["@/providers/auth/session"] = session;
  modules["@/components/site-header"] = load("components/site-header.tsx", modules, env);
  const layout = load("app/layout.tsx", modules, env).default;
  const workspace = load("app/workspace/page.tsx", modules, env).default;
  async function publicPage(file = "app/projects/page.tsx") {
    const page = load(file, modules, env).default;
    return renderToStaticMarkup(await layout({ children: await page() }));
  }
  return {
    env, db, cookies, session, publicPage,
    workspace: async () => renderToStaticMarkup(await workspace()),
    logout: load("app/api/logout/route.ts", modules, env).POST,
  };
}

const signIn = /127\.0\.0\.1:3212\/login\?next=http%3A%2F%2F127.0.0.1%3A3211%2Fworkspace/;

test("匿名访问不要求登录配置，工作台保留统一登录和回跳", async () => {
  const { env, cookies, db, publicPage, workspace } = fixture();
  cookies.clear();
  db.connectMongo = () => assert.fail("匿名请求不应连接会话库");
  delete env.MONGODB_URI;
  delete env.AUTH_SECRET;
  assert.match(await publicPage(), /登录　↗/);
  await assert.rejects(workspace(), signIn);
  cookies.set("test_session", { value: "old-cookie" });
  assert.match(await publicPage(), /ZMZAI 产品目录/);
  assert.match(await workspace(), /暂时无法验证登录状态/);
});

test("旧 Cookie 遇到连接故障时三个公开页仍有产品信息，工作台和退出暂停，恢复后重新验证", async () => {
  const { db, cookies, publicPage, workspace, logout } = fixture();
  assert.match(await publicPage(), /进入工作台/);
  assert.match(await workspace(), /private:Fixture User/);
  db.connectMongo = async () => { throw new mongoose.Error.MongooseServerSelectionError("offline"); };
  for (const file of ["app/page.tsx", "app/projects/page.tsx", "app/about/page.tsx"]) {
    const html = await publicPage(file);
    assert.match(html, /Zheye/);
    assert.match(html, /ZMZAI Code/);
    assert.match(html, /重试验证/);
    assert.doesNotMatch(html, /Fixture User|进入工作台/);
  }
  cookies.set("zmzai_lang", { value: "en" });
  const paused = await workspace();
  assert.match(paused, /can’t verify your session/);
  assert.doesNotMatch(paused, /private:|Fixture User/);
  assert.equal((await logout()).status, 503);
  assert.equal(cookies.get("test_session").value, "old-cookie");
  db.connectMongo = async () => {};
  assert.match(await publicPage(), /Workspace/);
  assert.match(await workspace(), /private:Fixture User/);
  assert.equal((await logout()).status, 200);
  assert.equal(cookies.get("test_session"), "");
});

test("连接迟迟未建立时公开页有等待上限，迟到的连接不再触发查询", { timeout: 2500 }, async () => {
  const { db, publicPage } = fixture();
  let connect;
  let reads = 0;
  db.connectMongo = () => new Promise((resolve) => { connect = resolve; });
  db.SessionModel.findOne = async () => { reads++; return null; };
  const html = await publicPage();
  assert.match(html, /ZMZAI 产品目录/);
  assert.match(html, /重试验证/);
  connect();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(reads, 0);
});

test("已连接后查询挂起也有总时限，超时取消查询，迟到的结果不授权", { timeout: 2500 }, async () => {
  const { db, workspace, session } = fixture();
  let signal, finish;
  let userReads = 0;
  db.SessionModel.findOne = (_, __, options) => {
    signal = options.signal;
    return new Promise((resolve) => { finish = resolve; });
  };
  db.UserModel.findById = async () => { userReads++; return active; };
  assert.match(await workspace(), /暂时无法验证登录状态/);
  assert.ok(signal.aborted);
  finish({ userId: active._id });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(userReads, 0, "超时后不能继续取用户");
  db.SessionModel.findOne = async () => null;
  assert.deepEqual(await session.getSession(), { status: "anonymous" });
});

test("失效会话、停用和邮箱未验证的普通用户均不能进入工作台，保留管理员规则", async () => {
  const { db, workspace } = fixture();
  for (const user of [null, { ...active, status: "disabled" }, { ...active, emailVerified: false }]) {
    db.UserModel.findById = async () => user;
    await assert.rejects(workspace(), signIn);
  }
  db.UserModel.findById = async () => ({ ...active, emailVerified: false, role: "admin" });
  assert.match(await workspace(), /private:Fixture User/);
  db.SessionModel.findOne = async () => null;
  await assert.rejects(workspace(), signIn);
});

test("只处理会话依赖故障，普通代码错误和无关的 MongoDB 错误继续抛出", async () => {
  const { db, workspace, publicPage } = fixture();
  db.UserModel.findById = async () => { throw new mongoose.mongo.MongoNetworkError("offline"); };
  assert.match(await workspace(), /暂时无法验证登录状态/);
  for (const error of [new TypeError("bug"), new mongoose.mongo.MongoServerError({ code: 11000 })]) {
    db.UserModel.findById = async () => { throw error; };
    await assert.rejects(publicPage(), (caught) => caught === error);
    await assert.rejects(workspace(), (caught) => caught === error);
  }
});
