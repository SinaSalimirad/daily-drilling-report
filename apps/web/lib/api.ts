import type { App } from "@daily-drilling-report/api/app";
import { treaty } from "@elysiajs/eden";

export const api = treaty<App>("/api", {
  keepDomain: true,
  // Shared validation schemas expect ISO date strings.
  parseDate: false,
});
