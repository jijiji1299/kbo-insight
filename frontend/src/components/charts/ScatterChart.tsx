import { Link } from "react-router-dom";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart as RechartsScatter,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

export interface ScatterPoint {
  name: string;
  x: number;
  y: number;
  playerPath: string;
}

interface ScatterChartProps {
  title: string;
  xLabel: string;
  yLabel: string;
  points: ScatterPoint[];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ScatterPoint }[];
}) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <Link to={p.playerPath}>{p.name}</Link>
      <div>
        {p.x.toFixed(2)} / {p.y.toFixed(2)}
      </div>
    </div>
  );
}

export function ScatterChart({ title, xLabel, yLabel, points }: ScatterChartProps) {
  const data = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">{title}</h3>
      <p className="chart-box__hint">
        {xLabel} vs {yLabel} (점 클릭 시 투수 상세)
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <RechartsScatter margin={{ bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name={xLabel} />
          <YAxis type="number" dataKey="y" name={yLabel} />
          <ZAxis range={[60, 60]} />
          <Tooltip content={<CustomTooltip />} />
          <Scatter
            data={data}
            fill="#0747a6"
            cursor="pointer"
            onClick={(d) => {
              const p = d as unknown as ScatterPoint;
              if (p?.playerPath) window.location.assign(p.playerPath);
            }}
          />
        </RechartsScatter>
      </ResponsiveContainer>
    </div>
  );
}