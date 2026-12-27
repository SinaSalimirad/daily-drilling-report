import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reportModules } from "@/components/layouts/report-modules";

export function generateStaticParams() {
  return reportModules
    .filter(
      ({ slug }) =>
        !["wells", "wellbore", "assembly", "drill-string"].includes(slug),
    )
    .map(({ slug }) => ({ module: slug }));
}

export default async function ModulePage({ params }: PageProps<"/[module]">) {
  const { module: slug } = await params;
  const item = reportModules.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const Icon = item.icon;
  return (
    <div className="w-full px-4 py-8 sm:px-5">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-teal-800 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All modules
      </Link>
      <h1 className="mt-6 flex items-center gap-3 text-2xl font-semibold tracking-tight">
        <Icon aria-hidden="true" className="size-6 text-teal-700" />
        {item.name}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
      <section className="mt-6 rounded-xl border">
        <h2 className="border-b bg-muted/50 px-5 py-3 text-sm font-medium">
          Module fields
        </h2>
        <ul className="divide-y text-sm">
          {item.fields.map((field) => (
            <li className="px-5 py-3" key={field}>
              {field}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
