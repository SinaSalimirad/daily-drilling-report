import { logixlysia } from "logixlysia";
import { logixlysiaConfig } from "../config/logger.config";

export const logger = logixlysia({
  preset: "dev",
  config: logixlysiaConfig,
});
