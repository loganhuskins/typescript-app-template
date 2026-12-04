// Serves the export in `out/` on this checkout's PORT. Run through `pnpm preview` after `pnpm build`.
import { resolve } from "node:path";
import { loadConfigOrExit } from "./load-config.ts";
import { createStaticServer } from "./static-server.ts";

const { port } = loadConfigOrExit();
createStaticServer(resolve("out")).listen(port, () => {
  console.log(`Serving out/ at http://localhost:${port}`);
});
