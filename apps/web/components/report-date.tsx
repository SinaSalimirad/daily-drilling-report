"use client";
import {
  type SnapshotDocument,
  snapshotDocumentSchema,
} from "@daily-drilling-report/validations";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";
import { useActiveWell } from "@/hooks/use-active-well";
import { api } from "@/lib/api";

type ReportDate = [
  Date | undefined,
  Dispatch<SetStateAction<Date | undefined>>,
];
type Selection = {
  id: string;
  well_id: string;
  report_no: number;
  date: string;
};
const Context = createContext<ReportDate | null>(null);
const SelectionContext = createContext<{
  report: Selection | null;
  open: (report: Selection | null) => void;
} | null>(null);
export function ReportDateProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState<Date>();
  const [selected, open] = useState<Selection | null>(null);
  const { well } = useActiveWell();
  useEffect(() => setDate(new Date()), []);
  const report = selected?.well_id === well?.id ? selected : null;
  return (
    <Context.Provider
      value={[
        date,
        (next) => {
          open(null);
          setDate(next);
        },
      ]}
    >
      <SelectionContext.Provider value={{ report, open }}>
        {children}
      </SelectionContext.Provider>
    </Context.Provider>
  );
}
export function useReportDate() {
  const state = useContext(Context);
  if (!state) throw Error("Missing report date provider");
  return state;
}
export function useReport() {
  const state = useContext(SelectionContext);
  if (!state) throw Error("Missing report provider");
  return state;
}

export function useSnapshot() {
  const { report } = useReport();
  const client = useQueryClient();
  const queryKey = ["snapshot", report?.well_id, report?.id];
  const query = useQuery({
    queryKey,
    enabled: !!report,
    retry: 1,
    queryFn: async ({ signal }) => {
      if (!report) throw Error("No report selected");
      const { data, error } = await api
        .snapshots({ id: report.id })
        .get({ query: { well_id: report.well_id }, fetch: { signal } });
      if (error) throw Error("Could not load report");
      return snapshotDocumentSchema.parse(data);
    },
  });
  async function update(
    changes: Partial<Pick<SnapshotDocument, "wellbores" | "assembly">>,
  ) {
    await client.cancelQueries({ queryKey });
    client.setQueryData<SnapshotDocument>(
      queryKey,
      (prev) => prev && { ...prev, ...changes },
    );
  }
  return { id: report?.id, query, update, queryKey };
}
