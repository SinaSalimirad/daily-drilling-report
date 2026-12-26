"use client";

import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { moduleGroups } from "@/components/layouts/report-modules";
import { Input } from "@/components/ui/input";

export default function Home() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = moduleGroups
    .map((group) => ({
      ...group,
      modules: group.modules.filter((item) =>
        [group.name, item.name, item.description, ...item.fields]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ),
    }))
    .filter((group) => group.modules.length);
  return (
    <div className="flex-1 bg-zinc-50">
      <div className="w-full px-4 py-8 sm:px-5 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">
            Report modules
          </h1>
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Find a module"
              placeholder="Find a module…"
              className="h-10 bg-background pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {matches.map((group) => (
            <section
              key={group.name}
              className="overflow-hidden rounded-xl border bg-background"
            >
              <h2 className="flex items-center justify-between border-b px-5 py-3 text-sm font-semibold text-teal-900">
                {group.name}
                <span className="text-xs font-normal tabular-nums text-muted-foreground">
                  {group.modules.length}
                </span>
              </h2>
              <ul className="divide-y">
                {group.modules.map(
                  ({ slug, name, description, icon: Icon }) => (
                    <li key={slug}>
                      <Link
                        href={`/${slug}`}
                        className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-teal-50/60 focus-visible:outline-offset-[-3px]"
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-5 shrink-0 text-teal-700"
                          strokeWidth={1.7}
                        />
                        <span className="flex-1">
                          <span className="block text-sm font-medium">
                            {name}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {description}
                          </span>
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-4 text-zinc-400 group-hover:text-teal-700"
                        />
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </section>
          ))}
        </div>
        {!matches.length && (
          <output className="block py-10 text-center text-sm text-muted-foreground">
            No matching modules. Try a different name or measurement.
          </output>
        )}
      </div>
    </div>
  );
}
