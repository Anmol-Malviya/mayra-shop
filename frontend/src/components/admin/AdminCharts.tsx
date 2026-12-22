"use client";

import { useState } from "react";
import { formatInr } from "./adminApi";

export interface TrendPoint {
  label: string;
  revenue: number;
  orders: number;
}

export function SalesTrendChart({ data }: { data: TrendPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-xs text-stone-400">
        No sales data recorded in this date range.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);
  const w = 640;
  const h = 210;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;
  const barW = Math.max(8, Math.min(34, (chartW / data.length) * 0.62));
  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="min-w-0">
      <div className="mb-2 flex min-h-[20px] flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        {hovered ? (
          <span>
            <strong className="text-[#141414]">{hovered.label}</strong> · Revenue{" "}
            <strong className="text-mayra-orange">{formatInr(hovered.revenue)}</strong> · Orders{" "}
            <strong className="text-[#141414]">{hovered.orders}</strong>
          </span>
        ) : (
          <span>Hover or tap a bar to inspect daily revenue &amp; orders</span>
        )}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full min-w-[300px]" role="img" aria-label="Sales revenue trend chart">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + chartH * (1 - t);
            return (
              <g key={t}>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#EFE8E0" strokeDasharray={t === 0 ? undefined : "3 3"} />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#78716C">
                  {t === 0 ? "₹0" : formatInr(Math.round(maxRev * t))}
                </text>
              </g>
            );
          })}
          {data.map((pt, i) => {
            const cx = padL + (chartW / data.length) * (i + 0.5);
            const barH = Math.max(pt.revenue > 0 ? 4 : 0, (pt.revenue / maxRev) * chartH);
            const y = padT + chartH - barH;
            const active = hoverIdx === i;
            const showLabel = data.length <= 10 || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0;
            return (
              <g
                key={pt.label}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setHoverIdx(i)}
                className="cursor-pointer"
              >
                <rect x={cx - chartW / data.length / 2} y={padT} width={chartW / data.length} height={chartH} fill="transparent" />
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={active ? "#FB4D00" : "#E85D04"}
                  opacity={hoverIdx === null || active ? 1 : 0.45}
                />
                {showLabel && (
                  <text x={cx} y={h - 10} textAnchor="middle" fontSize="9.5" fill="#78716C">
                    {pt.label.slice(-5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function HorizontalMetricBars({
  items,
  formatValue,
}: {
  items: Array<{ label: string; sublabel?: string; value: number }>;
  formatValue?: (v: number) => string;
}) {
  if (!items.length) {
    return <p className="py-6 text-center text-xs text-stone-400">No data available.</p>;
  }
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={`${item.label}-${item.sublabel ?? ""}`} className="min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0 truncate font-medium text-[#141414]">
              {item.label}
              {item.sublabel && <span className="ml-1.5 font-normal text-stone-400">{item.sublabel}</span>}
            </div>
            <span className="shrink-0 font-semibold text-stone-700">
              {formatValue ? formatValue(item.value) : item.value.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3ECE4]">
            <div
              className="h-full rounded-full bg-mayra-orange transition-all duration-300"
              style={{ width: item.value > 0 ? `${Math.max(4, (item.value / max) * 100)}%` : "0%" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
