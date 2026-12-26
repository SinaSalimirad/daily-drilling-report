import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { type ModuleItem, reportModules } from "./report-modules";
import { iconColors, type RibbonGroup } from "./ribbon-tabs";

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
        "rounded-[3px] text-[12px] font-normal text-zinc-800 hover:border-zinc-300 hover:bg-zinc-200/80 aria-[current=page]:border-emerald-700/25 aria-[current=page]:bg-emerald-100/70",
        large
          ? "h-[74px] w-[74px] flex-col justify-start gap-1 px-1 pt-1.5"
          : "h-[24px] w-full justify-start gap-1.5 px-1.5",
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={large ? 1.5 : 1.9}
        className={cn(large ? "size-7" : "size-4", iconColors[slug])}
      />
      <span
        className={
          large
            ? "max-w-full text-center leading-[14px] whitespace-normal"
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
      className="flex flex-col items-center gap-0.5 px-2"
    >
      <div className="flex items-start gap-0.5">
        {group.large.map((slug) => (
          <Command key={slug} slug={slug} large />
        ))}
        {group.compact && (
          <div className="flex flex-col gap-px">
            {group.compact.map((slug) => (
              <Command key={slug} slug={slug} />
            ))}
          </div>
        )}
      </div>
      <h2 className="text-center text-[11px] leading-4 text-zinc-600">
        {group.label}
      </h2>
    </section>
  );
}
