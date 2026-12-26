import { WellDialog } from "./_components/well-dialog";
import { WellsTable } from "./_components/wells-table";

export default function WellsPage() {
  return (
    <section className="w-full min-w-0 px-4 py-6 sm:px-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Wells</h1>
        <WellDialog />
      </div>
      <WellsTable />
    </section>
  );
}
