import openapi from "@elysia/openapi";
import { Elysia } from "elysia";
import { assemblyRoutes } from "./modules/assembly";
import { bitRoutes } from "./modules/bit";
import { hydraulicsRoutes } from "./modules/hydraulics";
import { mudRoutes } from "./modules/mud";
import { pitRoutes } from "./modules/pit";
import { pumpRoutes } from "./modules/pump";
import { snapshotRoutes } from "./modules/snapshot";
import { wellRoutes } from "./modules/well";
import { wellboreRoutes } from "./modules/wellbore";
import { logger } from "./plugins/logixlysia.plugin";

export const app = new Elysia()
  .use(openapi())
  .use(logger)
  .get("/health", () => ({ status: "ok" }))
  .use(wellRoutes)
  .use(assemblyRoutes)
  .use(bitRoutes)
  .use(hydraulicsRoutes)
  .use(mudRoutes)
  .use(pitRoutes)
  .use(pumpRoutes)
  .use(snapshotRoutes)
  .use(wellboreRoutes);

export type App = typeof app;
