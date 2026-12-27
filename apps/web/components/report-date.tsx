"use client";
import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";

type ReportDate = [
  Date | undefined,
  Dispatch<SetStateAction<Date | undefined>>,
];
const Context = createContext<ReportDate | null>(null);
export function ReportDateProvider({ children }: { children: ReactNode }) {
  const state = useState<Date>();
  const [, setDate] = state;
  useEffect(() => setDate(new Date()), []);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useReportDate() {
  const state = useContext(Context);
  if (!state) throw Error("Missing report date provider");
  return state;
}
