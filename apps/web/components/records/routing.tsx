import { GridSelect } from "@/components/grid-select";

const routes = ["Unknown", "Connected", "Disconnected"] as const;
export function Routing({
  name,
  value,
  change,
}: {
  name: string;
  value: boolean | null;
  change: (value: boolean | null) => void;
}) {
  return (
    <GridSelect
      name={name}
      options={routes}
      label={(r) => r}
      value={value === null ? "Unknown" : value ? "Connected" : "Disconnected"}
      onChange={(next) =>
        change(next === "Unknown" ? null : next === "Connected")
      }
    />
  );
}
