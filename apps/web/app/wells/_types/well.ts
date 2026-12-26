import type {
  CreateWell,
  UpdateWell,
} from "@daily-drilling-report/validations";
import type { Well } from "@/types/well.type";

export type WellDialogProps = { well?: Well };
export type DeleteWellDialogProps = { well: Well };

export type WellChange =
  | { action: "create"; input: CreateWell }
  | { action: "update"; id: string; input: UpdateWell }
  | { action: "delete"; well: Well };
