"use client";

import {
  ChevronDown,
  ChevronUp,
  Download,
  FolderOpen,
  Printer,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState } from "react";
import { useReport } from "@/components/report-date";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useExportReport } from "@/hooks/use-export-report";
import { moduleGroups } from "./report-modules";
import { CommandGroup } from "./ribbon-group";
import { ribbonTabs } from "./ribbon-tabs";

function FileMenu() {
  const { report } = useReport();
  const pdf = useExportReport();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-8 rounded-none px-4 text-[13px] font-normal text-white hover:bg-black/15 hover:text-white aria-expanded:bg-black/20 aria-expanded:text-white"
          />
        }
      >
        File
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuItem render={<Link href="/" />}>
          <FolderOpen /> All modules
        </DropdownMenuItem>
        {report ? (
          <DropdownMenuItem
            disabled={pdf.isPending}
            onClick={() => pdf.mutate(report)}
          >
            <Download /> {pdf.isPending ? "Exporting…" : "Export PDF"}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem render={<Link href="/reports" />}>
            <Download /> Export PDF…
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => window.print()}>
          <Printer /> Print
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ReportRibbon() {
  const [collapsed, setCollapsed] = useState(false);
  const path = usePathname();
  const currentTab =
    moduleGroups.find((group) =>
      group.modules.some((item) => path === `/${item.slug}`),
    )?.name ?? "Home";
  const [initialTab] = useState(currentTab);
  const Toggle = collapsed ? ChevronDown : ChevronUp;
  return (
    <nav aria-label="Report modules">
      <Tabs defaultValue={initialTab} className="w-full gap-0">
        <div className="flex items-end pr-2">
          <FileMenu />
          <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
            <TabsList
              aria-label="Module categories"
              activateOnFocus
              className="flex rounded-none bg-transparent p-0"
            >
              {ribbonTabs.map(({ name }) => (
                <TabsTrigger
                  key={name}
                  value={name}
                  onClick={(event) => setCollapsed(event.detail === 2)}
                  className="h-8 flex-none rounded-none rounded-t-md border-none px-4 text-[13px] font-normal text-white hover:bg-white/10 hover:text-white focus-visible:ring-inset data-active:bg-background data-active:font-medium data-active:text-emerald-900 data-active:hover:bg-background data-active:hover:text-emerald-900 group-data-[variant=default]/tabs-list:data-active:shadow-none"
                >
                  {name}
                  {name === currentTab && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 h-0.5 w-4 rounded-full bg-white/70 in-data-active:hidden"
                    />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="mb-0.5 rounded-sm text-white hover:bg-white/15 hover:text-white aria-expanded:bg-transparent aria-expanded:text-white aria-expanded:hover:bg-white/15"
            aria-controls="report-ribbon"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand ribbon" : "Collapse ribbon"}
            onClick={() => setCollapsed(!collapsed)}
          >
            <Toggle aria-hidden="true" />
          </Button>
        </div>
        <div id="report-ribbon" hidden={collapsed} className="bg-background">
          <TooltipProvider delay={450}>
            {ribbonTabs.map(({ name, groups }) => (
              <TabsContent key={name} value={name} className="overflow-x-auto">
                <div className="flex w-max items-stretch px-1 py-1.5">
                  {groups.map((group, index) => (
                    <Fragment key={group.label}>
                      {index > 0 && (
                        <Separator
                          orientation="vertical"
                          className="my-2 bg-zinc-200/80"
                        />
                      )}
                      <CommandGroup group={group} />
                    </Fragment>
                  ))}
                </div>
              </TabsContent>
            ))}
          </TooltipProvider>
        </div>
      </Tabs>
    </nav>
  );
}
