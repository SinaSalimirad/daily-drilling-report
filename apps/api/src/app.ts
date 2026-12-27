import { Elysia } from "elysia";
import { assemblyRoutes } from "./modules/assembly";
import { wellRoutes } from "./modules/well";
import { wellboreRoutes } from "./modules/wellbore";

export const app = new Elysia()
  .get("/health", () => ({ status: "ok" }))
  .use(wellRoutes)
  .use(assemblyRoutes)
  .use(wellboreRoutes);
