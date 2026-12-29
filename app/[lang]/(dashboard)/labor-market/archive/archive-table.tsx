"use client";

import { useState, type ReactNode } from "react";

export function ArchiveTable({
  label,
  head,
  titles,
  children,
}: {
  label: string;
  head: ReactNode;
  titles: string[];
  children: ReactNode[];
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  return (
    <>
      <label className="block text-sm font-medium">
        {label}
        <input
          type="search"
          className="block mt-2 w-full max-w-md rounded-lg border bg-background p-3"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="rounded-xl border overflow-auto">
        <table className="w-full text-left text-sm">
          {head}
          <tbody>
            {children.filter((_, i) => titles[i].toLowerCase().includes(query))}
          </tbody>
        </table>
      </div>
    </>
  );
}
