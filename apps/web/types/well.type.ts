import type { Treaty } from "@elysiajs/eden";
import type { api } from "@/lib/api";

export type Well = Treaty.Data<typeof api.wells.get>[number];
