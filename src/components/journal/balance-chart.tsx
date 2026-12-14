"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface BalancePoint {
  label: string;
  balance: number;
}

export function BalanceChart({ data, ariaLabel }: { data: BalancePoint[]; ariaLabel: string }) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C6A15B" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#C6A15B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#D6D0C1" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#5B6779", fontSize: 12 }} minTickGap={24} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            domain={["dataMin - 100", "dataMax + 100"]}
            tickFormatter={(v: number) => `$${Math.round(v).toLocaleString("en-US")}`}
            tick={{ fill: "#5B6779", fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [`$${Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, "Realized balance"]}
            contentStyle={{ borderRadius: 6, borderColor: "#D6D0C1", background: "#FBFAF7", fontSize: 13 }}
          />
          <Area type="stepAfter" dataKey="balance" stroke="#8A6A2F" strokeWidth={2} fill="url(#balanceFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
