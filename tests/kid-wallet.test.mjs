import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("wallet preserves context for short labels and handles missing or repeated titles", async () => {
  const server = await createServer({
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  try {
    const { WalletDetails } = await server.ssrLoadModule("/src/pages/Kid/Dashboard/KidWallet.jsx");
    const lines = [
      { title: "Mua vòng?", label: "Mua" },
      { title: "Phụ ai?" },
      { label: "Công ở quán" },
      { label: "Bánh mì", title: "Bánh mì" },
    ].map(line => ({ ...line, day: 1, amount: -1, balanceAfter: 5 }));
    const html = renderToStaticMarkup(React.createElement(WalletDetails, { wallet: { coins: 5, lines } }));
    assert.match(html, /Mua<small>Mua vòng\?<\/small>/);
    assert.match(html, /<td>Phụ ai\?<\/td>/);
    assert.match(html, /<td>Công ở quán<\/td>/);
    assert.equal(html.split("Bánh mì").length, 2);
  } finally {
    await server.close();
  }
});
