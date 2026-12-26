export type Value = number | null;

export type Input = Value | undefined;

export type Context = { well_id: string; snapshot_id: string | null };

export type Snapshot = {
  id: string;
  well_id: string;
  date: string;
  report_no: number;
};

export type Ordered = { id: string; sort_order: number };
