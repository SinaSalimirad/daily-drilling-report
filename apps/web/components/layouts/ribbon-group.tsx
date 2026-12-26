import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { type ModuleItem, reportModules } from "./report-modules";
import type { RibbonGroup } from "./ribbon-tabs";

const modules = new Map(reportModules.map((item) => [item.slug, item]));

function Command({
  slug,
  large = false,
}: {
  slug: ModuleItem["slug"];
  large?: boolean;
}) {
  const path = usePathname();
  const item = modules.get(slug);
  if (!item) return null;
  const Icon = item.icon;
  return (
    <Button
      nativeButton={false}
      render={<Link href={`/${slug}`} />}
      title={item.description}
      aria-current={path === `/${slug}` ? "page" : undefined}
      variant="ghost"
      className={cn(
        "rounded-md text-[13px] font-normal text-zinc-800 hover:bg-emerald-900/[0.06] aria-[current=page]:border-emerald-700/20 aria-[current=page]:bg-emerald-700/10 aria-[current=page]:text-emerald-900",
        large
          ? "h-[78px] w-20 flex-col justify-start gap-1.5 px-1 pt-1.5 font-medium"
          : "h-[26px] w-full justify-start gap-2 px-2",
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={large ? 1.65 : 1.8}
        className={
          large
            ? "size-7 text-emerald-800"
            : "size-4 text-slate-600 group-aria-[current=page]/button:text-emerald-800"
        }
      />
      <span
        className={
          large
            ? "max-w-full text-center leading-[15px] whitespace-normal"
            : undefined
        }
      >
        {item.name}
      </span>
    </Button>
  );
}

export function CommandGroup({ group }: { group: RibbonGroup }) {
  return (
    <section
      aria-label={group.label}
      className="flex flex-col items-center gap-1 px-2 sm:px-3"
    >
      <div className="flex items-center gap-1">
        {group.large.map((slug) => (
          <Command key={slug} slug={slug} large />
        ))}
        {group.compact && (
          <div className="flex flex-col">
            {group.compact.map((slug) => (
              <Command key={slug} slug={slug} />
            ))}
          </div>
        )}
      </div>
      <h2 className="text-center text-[11px] font-medium leading-4 tracking-wide text-zinc-500">
        {group.label}
      </h2>
    </section>
  );
}
