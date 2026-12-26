import type { CreateWell } from "@daily-drilling-report/validations";

export type Well = CreateWell & {
  id: string;
  created_at: string;
  updated_at: string;
};
