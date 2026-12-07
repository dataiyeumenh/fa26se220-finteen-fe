import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { LOGIN_FAILURE_MESSAGE } from "../src/lib/authMessages.js";

test("wrong-portal screens never link to or identify the other login portal in either direction", async () => {
  const memory = () => {
    const data = new Map();
    return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  };
  globalThis.localStorage = memory();
  globalThis.sessionStorage = memory();
  const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false }, appType: "custom" });
  const originalFetch = globalThis.fetch;
  let roles = ["GAME_EDITOR"];
  try {
    const { auth } = await server.ssrLoadModule("/src/api/auth.api.js");
    const { default: AuthForm } = await server.ssrLoadModule("/src/features/workspace/AuthForm.jsx");
    globalThis.fetch = async (url) => ({
      ok: true, status: 200,
      json: async () => ({ code: 0, result: url.endsWith("/me")
        ? { id: "account", displayName: "Test", plans: [], roles }
        : { accessToken: "token", expiresIn: 60 } }),
    });
    for (const internal of [false, true]) {
      roles = internal ? [] : ["GAME_EDITOR"];
      await auth.login("test@example.com", "password");
      const html = renderToString(React.createElement(MemoryRouter, {
        initialEntries: [internal ? "/internal/login" : "/login"],
      }, React.createElement(AuthForm, { internal })));
      assert.ok(html.includes(LOGIN_FAILURE_MESSAGE));
      assert.doesNotMatch(html, /\/internal\/login|href="\/login"|tài khoản nội bộ|không tồn tại/i);
      auth.logout();
    }
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});

test("real accounts render settings and server plans without demo activation or local profile writes", async () => {
  const memory = () => {
    const data = new Map();
    return { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  };
  globalThis.localStorage = memory();
  globalThis.sessionStorage = memory();
  globalThis.window = { addEventListener() {} };
  const server = await createServer({
    optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  const originalFetch = globalThis.fetch;
  try {
    const { auth } = await server.ssrLoadModule("/src/api/auth.api.js");
    const { default: OtpForm } = await server.ssrLoadModule(
      "/src/features/auth/OtpForm.jsx",
    );
    const otpHtml = renderToString(
      React.createElement(OtpForm, {
        email: "real@example.com",
        mode: "verify",
        cooldown: 60,
      }),
    );
    assert.match(otpHtml, /autoComplete="one-time-code"/);
    assert.match(otpHtml, /Gửi lại mã.*60s/);
    assert.doesNotMatch(otpHtml, /name="newPassword"/);
    const resetHtml = renderToString(
      React.createElement(OtpForm, {
        email: "real@example.com",
        mode: "reset",
        cooldown: 60,
      }),
    );
    assert.match(resetHtml, /name="newPassword"/);
    assert.match(resetHtml, /name="confirm"/);
    const { Overview, Plans, Settings } = await server.ssrLoadModule(
      "/src/features/workspace/Overview.jsx",
    );
    const { default: AccountSettings } = await server.ssrLoadModule(
      "/src/features/auth/AccountSettings.jsx",
    );
    globalThis.fetch = async (url) => ({
      ok: true,
      status: 200,
      json: async () => ({
        code: 0,
        result: url.endsWith("/me")
          ? {
              id: "real",
              displayName: "API User",
              email: "real@example.com",
              plans: ["PARENT"],
              roles: [],
            }
          : { accessToken: "test-token", expiresIn: 60, refreshToken: null },
      }),
    });
    await auth.login("real@example.com", "test-password");
    const render = (Component) =>
      renderToString(
        React.createElement(MemoryRouter, null, React.createElement(Component)),
      );
    assert.match(render(Overview), /API User/);
    assert.match(render(Settings), /name="oldPassword"/);
    assert.match(render(Settings), /Liên kết Google/);
    assert.doesNotMatch(render(Settings), /name="name"/);
    const plansHtml = render(Plans);
    assert.doesNotMatch(plansHtml, /Kích hoạt gói thử|owned-package-title|Gói đang sử dụng/);
    assert.match(plansHtml, /Đang tải bảng giá/);
    const googleOnlyHtml = renderToString(React.createElement(AccountSettings, {
      actor: {
        role: "parent",
        displayName: "Google User",
        email: "google@example.com",
        plans: ["parent"],
        providers: ["GOOGLE"],
      },
    }));
    assert.match(googleOnlyHtml, /Đã liên kết Google/);
    assert.match(googleOnlyHtml, /Đăng nhập được quản lý bởi Google/);
    assert.match(googleOnlyHtml, /<fieldset disabled=""/);
    assert.doesNotMatch(googleOnlyHtml, />Liên kết Google</);
    auth.logout();
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});
