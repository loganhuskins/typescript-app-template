// Starts the e2e dev server on this checkout's E2E_PORT. Playwright's `webServer` runs this.
import { loadConfigOrExit } from "./load-config.ts";
import { runNextDev } from "./run-next-dev.ts";

runNextDev(loadConfigOrExit().e2ePort);
