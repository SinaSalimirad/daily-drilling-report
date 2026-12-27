import { Elysia } from "elysia";
import { wellRoutes } from "./modules/well";
import { wellboreRoutes } from "./modules/wellbore";

export const app = new Elysia()
  .get("/health", () => ({ status: "ok" }))
  .use(wellRoutes)
  .use(wellboreRoutes);
