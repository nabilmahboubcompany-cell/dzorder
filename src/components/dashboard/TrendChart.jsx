import {
  Area,
  CartesianGrid,
  ComposedChart,
  Bar,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SERIES_LABELS = {
  orders: "طلبات",
  confirmed: "مؤكدة",
  delivered: "مسلّمة",
  revenue: "إيرادات محققة",
};

/**
 * مخطط الطلبات. الوضع الافتراضي: إيرادات + أعمدة طلبات.
 * mode="lines": ثلاثة خطوط (طلبات، مؤكدة، مسلّمة).
 */
export default function TrendChart({ data = [], variant = "light", height, mode = "revenue" }) {
  if (!data.length) {
    return <p className="py-16 text-center text-[13px] text-muted-foreground">لا توجد بيانات في هذه الفترة.</p>;
  }

  const dark = variant === "dark";
  const linesMode = mode === "lines";
  const gridStroke = dark ? "hsl(0 0% 100% / 0.10)" : "hsl(var(--border))";
  const tickFill = dark ? "hsl(var(--rail-foreground) / 0.7)" : "hsl(var(--muted-foreground))";
  const barFill = dark ? "hsl(0 0% 100% / 0.18)" : "hsl(var(--foreground) / 0.08)";
  const strokes = {
    orders: "hsl(var(--chart-1))",
    confirmed: "hsl(var(--chart-3))",
    delivered: "hsl(var(--chart-2))",
    revenue: "hsl(var(--chart-1))",
  };

  return (
    <div className={cn("w-full", height ? "" : "h-[220px] sm:h-[300px]")} style={height ? { height } : undefined} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
          <YAxis
            yAxisId="orders"
            tick={{ fontSize: 11, fill: tickFill }}
            width={30}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          {linesMode ? null : (
            <YAxis
              yAxisId="revenue"
              orientation="right"
              tick={{ fontSize: 11, fill: tickFill }}
              width={52}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => (Number(value) >= 1000 ? `${Math.round(Number(value) / 1000)}ك` : value)}
            />
          )}
          <Tooltip
            cursor={dark ? { fill: "hsl(0 0% 100% / 0.05)" } : { fill: "hsl(var(--paper-2))" }}
            contentStyle={{
              borderRadius: 8,
              border: `1px solid ${dark ? "hsl(0 0% 100% / 0.12)" : "hsl(var(--border))"}`,
              background: dark ? "hsl(var(--rail-2))" : "hsl(var(--popover))",
              color: dark ? "hsl(var(--rail-foreground))" : "hsl(var(--foreground))",
              fontSize: 12,
              padding: "8px 12px",
              boxShadow: "0 8px 24px rgb(24 24 27 / 0.10)",
            }}
            labelStyle={{ color: tickFill, fontSize: 11 }}
            formatter={(value, name) => [name === "revenue" ? formatMoney(value) : value, SERIES_LABELS[name] || name]}
          />
          {linesMode ? (
            <>
              <Line yAxisId="orders" type="monotone" dataKey="orders" name="orders" stroke={strokes.orders} strokeWidth={2} dot={false} />
              <Line yAxisId="orders" type="monotone" dataKey="confirmed" name="confirmed" stroke={strokes.confirmed} strokeWidth={2} dot={false} />
              <Line yAxisId="orders" type="monotone" dataKey="delivered" name="delivered" stroke={strokes.delivered} strokeWidth={2} dot={false} />
            </>
          ) : (
            <>
              <Area
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                stroke="none"
                fill={strokes.revenue}
                fillOpacity={dark ? 0.18 : 0.08}
              />
              <Bar yAxisId="orders" dataKey="orders" name="orders" fill={barFill} radius={[3, 3, 0, 0]} maxBarSize={22} />
              <Line
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                name="revenue"
                stroke={strokes.revenue}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 3.5, strokeWidth: 0, fill: strokes.revenue }}
              />
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}