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

export interface CompareScatterPoint {
  name: string;
  x: number;
  y: number;
  playerPath: string;
  color: string;
}

interface CompareMetricScatterProps {
  title: string;
  hint?: string;
  xLabel: string;
  yLabel: string;
  points: CompareScatterPoint[];
  players: PlayerSlice[];
}

function ScatterTooltip({
  active,
  payload,
  xLabel,
  yLabel,
}: {
  active?: boolean;
  payload?: { payload: CompareScatterPoint }[];
  xLabel: string;
  yLabel: string;
}) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <Link to={p.playerPath}>{p.name}</Link>
      <div>
        {xLabel}: {p.x.toFixed(3)}
      </div>
      <div>
        {yLabel}: {p.y.toFixed(3)}
      </div>
    </div>
  );
}

export function CompareMetricScatter({
  title,
  hint,
  xLabel,
  yLabel,
  points,
  players,
}: CompareMetricScatterProps) {
  const data = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const byPlayer = players.map((pl) => ({
    slice: pl,
    data: data.filter((pt) => pt.color === pl.color),
  }));

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      {hint && <p className="chart-box__hint">{hint}</p>}
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name={xLabel} />
          <YAxis type="number" dataKey="y" name={yLabel} />
          <ZAxis range={[80, 80]} />
          <Tooltip content={<ScatterTooltip xLabel={xLabel} yLabel={yLabel} />} />
          <Legend />
          {byPlayer.map(({ slice, data: seriesData }) =>
            seriesData.length > 0 ? (
              <Scatter
                key={slice.name}
                name={slice.name}
                data={seriesData}
                fill={slice.color}
              />
            ) : null,
          )}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}