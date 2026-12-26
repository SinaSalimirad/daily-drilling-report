"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown, ChevronUp, FolderOpen, Printer } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CommandGroup } from "./ribbon-group";
import { ribbonTabs } from "./ribbon-tabs";

function FileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        render={
          <Button
            variant="ghost"
            className="h-8 rounded-none px-4 text-[13px] font-normal text-white hover:bg-black/15 hover:text-white aria-expanded:bg-black/20 aria-expanded:text-white"
          />
        }
      >
        File
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={1} className="z-50">
          <Popover.Popup className="w-48 rounded-b-md border bg-background p-1 shadow-lg">
            <Button
              nativeButton={false}
              render={<Link href="/" />}
              onClick={() => setOpen(false)}
              variant="ghost"
              className="w-full justify-start rounded-sm"
            >
              <FolderOpen />
              All modules
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start rounded-sm"
              onClick={() => {
                setOpen(false);
                window.print();
              }}
            >
              <Printer />
              Print
            </Button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ReportRibbon() {
  const [collapsed, setCollapsed] = useState(false);
  const Toggle = collapsed ? ChevronDown : ChevronUp;
  return (
    <nav aria-label="Report modules">
      <Tabs defaultValue="Home" className="w-full gap-0">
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
          {ribbonTabs.map(({ name, groups }) => (
            <TabsContent key={name} value={name} className="overflow-x-auto">
              <div className="flex w-max items-stretch px-1 py-1.5">
                {groups.map((group, index) => (
                  <Fragment key={group.label}>
                    {index > 0 && (
                      <Separator
                        orientation="vertical"
                        className="my-1.5 bg-zinc-200"
                      />
                    )}
                    <CommandGroup group={group} />
                  </Fragment>
                ))}
              </div>
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </nav>
  );
}
