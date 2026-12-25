// Optional local Vite adapter for Windows machines where native Rollup is unavailable.
const path = require("node:path");
const native = path.join(path.dirname(require.resolve("rollup")), "native.js");
const wasm =
  require.resolve("./node_modules/build-tools/node_modules/@rollup/wasm-node/dist/native.js");
// Use Rollup's official portable parser for this Node process only.
require(wasm);
require.cache[native] = require.cache[wasm];
