import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { PlayerSlice } from "@/components/compare/normalizeCompare";

export interface CompareBubblePoint {
  name: string;
  x: number;
  y: number;
  z: number;
  playerPath: string;
  color: string;
}

interface CompareBubbleChartProps {
  title: string;
  hint?: string;
  xLabel: string;
  yLabel: string;
  zLabel: string;
  points: CompareBubblePoint[];
  players: PlayerSlice[];
}

function BubbleTooltip({
  active,
  payload,
  xLabel,
  yLabel,
  zLabel,
}: {
  active?: boolean;
  payload?: { payload: CompareBubblePoint }[];
  xLabel: string;
  yLabel: string;
  zLabel: string;
}) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <Link to={p.playerPath}>{p.name}</Link>
      <div>
        {xLabel}: {p.x.toFixed(2)}
      </div>
      <div>
        {yLabel}: {p.y.toFixed(2)}
      </div>
      <div>
        {zLabel}: {p.z.toFixed(2)}
      </div>
    </div>
  );
}

export function CompareBubbleChart({
  title,
  hint,
  xLabel,
  yLabel,
  zLabel,
  points,
  players,
}: CompareBubbleChartProps) {
  const byPlayer = players.map((p) => ({
    slice: p,
    data: points.filter((pt) => pt.color === p.color),
  }));

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={320}>
        <ScatterChart margin={{ bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name={xLabel} />
          <YAxis type="number" dataKey="y" name={yLabel} />
          <ZAxis type="number" dataKey="z" range={[120, 520]} name={zLabel} />
          <Tooltip content={<BubbleTooltip xLabel={xLabel} yLabel={yLabel} zLabel={zLabel} />} />
          <Legend />
          {byPlayer.map(({ slice, data }) =>
            data.length > 0 ? (
              <Scatter key={slice.name} name={slice.name} data={data} fill={slice.color} />
            ) : null,
          )}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}