import { Elysia } from "elysia";
import { wellRoutes } from "./modules/well";

export const app = new Elysia()
  .get("/health", () => ({ status: "ok" }))
  .use(wellRoutes);
