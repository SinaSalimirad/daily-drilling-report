import openapi from "@elysia/openapi";
import { Elysia } from "elysia";
import { assemblyRoutes } from "./modules/assembly";
import { wellRoutes } from "./modules/well";
import { wellboreRoutes } from "./modules/wellbore";
import { logger } from "./plugins/logixlysia.plugin";

export const app = new Elysia()
  .use(openapi())
  .use(logger)
  .get("/health", () => ({ status: "ok" }))
  .use(wellRoutes)
  .use(assemblyRoutes)
  .use(wellboreRoutes);

export type App = typeof app;
