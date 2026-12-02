"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBJECTS } from "@/lib/config";

/** البحث والتصفية لدروس الطالب (عبر معلمات الرابط — تعمل مع SSR) */
export function LessonsFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  const currentSubject = searchParams.get("subject") ?? "all";
  const hasFilters = Boolean(searchParams.get("q") || searchParams.get("subject"));

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <form
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          updateParams({ q: query.trim() || null });
        }}
      >
        <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          placeholder="ابحث في عنوان الدرس أو محتواه…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="ps-9 pe-9"
          aria-label="البحث في الدروس"
        />
        {query && (
          <button
            type="button"
            aria-label="مسح البحث"
            className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => {
              setQuery("");
              updateParams({ q: null });
            }}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>
      <div className="sm:w-56">
        <Select
          value={currentSubject}
          onValueChange={(v) => updateParams({ subject: v === "all" ? null : v })}
        >
          <SelectTrigger aria-label="تصفية حسب المادة">
            <SelectValue placeholder="كل المواد" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="all">كل المواد</SelectItem>
            {SUBJECTS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {hasFilters && !isPending && (
        <button
          type="button"
          className="self-start text-xs font-medium text-primary hover:underline sm:self-center"
          onClick={() => {
            setQuery("");
            updateParams({ q: null, subject: null });
          }}
        >
          مسح التصفية
        </button>
      )}
    </div>
  );
}
