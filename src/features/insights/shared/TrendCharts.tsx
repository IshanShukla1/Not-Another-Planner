import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--nap-bg-modal)',
  border: '1px solid var(--nap-card-border-hover)',
  borderRadius: '12px',
  color: 'var(--nap-text-main)',
  fontSize: '12px',
  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.55)',
};

export function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/15 px-4 text-center text-xs text-[var(--nap-text-muted)]">
      {message}
    </div>
  );
}

interface OrdinalTrendChartProps {
  data: Array<{ date: string; label: string; value: number | null; textLabel: string | null }>;
  labelsMap: Record<number, string>;
  seriesName: string;
  emptyMessage: string;
  height?: number;
}

/**
 * Renders ordinal Mood / Energy ratings preserving exact category labels on the Y-axis
 * without turning subjective feelings into misleading arbitrary metrics.
 */
export function OrdinalTrendChart({
  data,
  labelsMap,
  seriesName,
  emptyMessage,
  height = 200,
}: OrdinalTrendChartProps) {
  const valid = data.filter((d) => d.value !== null);
  if (valid.length === 0) return <ChartEmpty message={emptyMessage} />;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={valid} margin={{ top: 12, right: 16, left: 4, bottom: 10 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--nap-text-muted)', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <YAxis
            domain={[1, 5]}
            ticks={[1, 2, 3, 4, 5]}
            padding={{ top: 8, bottom: 8 }}
            width={44}
            tickFormatter={(v) => labelsMap[Number(v)] ?? ''}
            tick={{ fill: 'var(--nap-text-secondary)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''}
            formatter={(value) => {
              const num = Number(value);
              return [labelsMap[num] ?? String(value), seriesName];
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            name={seriesName}
            stroke="var(--nap-accent-bright)"
            strokeWidth={2.4}
            dot={{ r: 4, fill: 'var(--nap-accent-soft)', stroke: 'var(--nap-accent-ink)', strokeWidth: 1.5 }}
            activeDot={{ r: 6, fill: 'var(--nap-accent-bright)', stroke: 'var(--nap-bg-modal)', strokeWidth: 2 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface MetricAreaChartProps {
  data: Array<{ date: string; label: string; value: number }>;
  unit: string;
  target?: number;
  emptyMessage: string;
  height?: number;
  gradientId: string;
}

export function MetricAreaChart({
  data,
  unit,
  target,
  emptyMessage,
  height = 190,
  gradientId,
}: MetricAreaChartProps) {
  if (data.length === 0) return <ChartEmpty message={emptyMessage} />;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: typeof target === 'number' && target > 0 ? 74 : 12, left: -12, bottom: 4 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--nap-accent-bright)" stopOpacity={0.42} />
              <stop offset="95%" stopColor="var(--nap-accent)" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--nap-text-muted)', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--nap-text-muted)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''}
            formatter={(value) => [`${value}${unit ? ` ${unit}` : ''}`, 'Logged']}
          />
          {typeof target === 'number' && target > 0 && (
            <ReferenceLine
              y={target}
              stroke="rgba(255,255,255,0.4)"
              strokeDasharray="4 4"
              label={{
                value: `Target ${target}${unit ? ` ${unit}` : ''}`,
                position: 'right',
                fill: 'var(--nap-text-secondary)',
                fontSize: 10,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--nap-accent-bright)"
            strokeWidth={2.2}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 5, fill: 'var(--nap-accent-soft)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface DistributionBarChartProps {
  data: Array<{ name: string; value: number }>;
  unit?: string;
  emptyMessage: string;
  height?: number;
}

export function DistributionBarChart({
  data,
  unit = 'entries',
  emptyMessage,
  height = 190,
}: DistributionBarChartProps) {
  const hasAny = data.some((d) => d.value > 0);
  if (!hasAny) return <ChartEmpty message={emptyMessage} />;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 6 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="name"
            interval={0}
            tick={{ fill: 'var(--nap-text-secondary)', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--nap-text-muted)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: 'rgba(var(--nap-accent-rgb), 0.1)' }}
            formatter={(value) => [`${value}${unit ? ` ${unit}` : ''}`, 'Total']}
          />
          <Bar dataKey="value" fill="var(--nap-accent)" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
