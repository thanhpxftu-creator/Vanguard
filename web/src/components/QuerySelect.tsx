"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Dropdown đồng bộ với query string để server render lại đúng dữ liệu
export function QuerySelect({
  param,
  value,
  options,
  label,
}: {
  param: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  label?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  return (
    <label className="filter-group">
      {label && <span>{label}</span>}
      <select
        className="filter-control"
        aria-label={label}
        value={value}
        onChange={(e) => {
          const params = new URLSearchParams(search.toString());
          params.set(param, e.target.value);
          router.push(`${pathname}?${params.toString()}`,{scroll:false});
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
