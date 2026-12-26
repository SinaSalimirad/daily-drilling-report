import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            nativeButton={false}
            render={<Link href={`/${slug}`} />}
            aria-current={path === `/${slug}` ? "page" : undefined}
            variant="ghost"
            className={cn(
              "relative rounded-md text-[13px] font-normal text-zinc-800 hover:bg-emerald-900/[0.06] aria-[current=page]:bg-emerald-700/[0.08] aria-[current=page]:after:absolute aria-[current=page]:after:inset-y-1 aria-[current=page]:after:left-0 aria-[current=page]:after:w-0.5 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-emerald-700 aria-[current=page]:text-emerald-900",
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
                  ? "my-0.75 size-5.5 text-emerald-800"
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
        }
      />
      <TooltipContent
        side="bottom"
        sideOffset={6}
        className="max-w-60 leading-5"
      >
        <div>
          <strong className="block font-semibold">{item.name}</strong>
          <span className="opacity-85">{item.description}</span>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export function CommandGroup({ group }: { group: RibbonGroup }) {
  return (
    <section
      aria-label={group.label}
      className="flex flex-col items-center gap-1 px-3"
    >
      <div className="flex items-start gap-1">
        {group.large.map((slug) => (
          <Command key={slug} slug={slug} large />
        ))}
        {group.compact && (
          <div className="relative top-1.25 flex flex-col">
            {group.compact.map((slug) => (
              <Command key={slug} slug={slug} />
            ))}
          </div>
        )}
      </div>
      <h2 className="text-center text-[11px] leading-4 tracking-wide text-zinc-500">
        {group.label}
      </h2>
    </section>
  );
}
