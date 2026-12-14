import {
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { PitchingTrendPoint } from "@/types/pitching";
import { fmtRate, toNum } from "@/utils/format";
import { pitchingAbbrWithName } from "@/utils/pitchingGlossary";

export interface PitcherK9Bb9Point {
  season: number;
  x: number;
  y: number;
  z: number;
  ip: number;
}

function toPoints(trends: PitchingTrendPoint[]): PitcherK9Bb9Point[] {
  return trends
    .map((t) => {
      const x = toNum(t.bb9);
      const y = toNum(t.k9);
      const ip = toNum(t.ip);
      if (
        x == null ||
        y == null ||
        ip == null ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        ip <= 0
      ) {
        return null;
      }
      return {
        season: t.season_year,
        x,
        y,
        z: Math.max(ip, 1),
        ip,
      };
    })
    .filter((p): p is PitcherK9Bb9Point => p != null)
    .sort((a, b) => a.season - b.season);
}

function K9Bb9Tooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: PitcherK9Bb9Point }[];
}) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div>시즌: {p.season}</div>
      <div>BB/9: {p.x.toFixed(2)}</div>
      <div>K/9: {p.y.toFixed(2)}</div>
      <div>IP: {fmtRate(p.ip, 1)}</div>
    </div>
  );
}

interface PitcherK9Bb9ScatterChartProps {
  trends: PitchingTrendPoint[];
}

export function PitcherK9Bb9ScatterChart({ trends }: PitcherK9Bb9ScatterChartProps) {
  const data = toPoints(trends);
  if (data.length === 0) return null;

  const ipMin = Math.min(...data.map((d) => d.z));
  const ipMax = Math.max(...data.map((d) => d.z));
  const zRange: [number, number] =
    ipMin === ipMax ? [120, 520] : [80, Math.min(620, 80 + ipMax * 8)];

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">K/9 × BB/9</h3>
      <p className="chart-box__hint">
        {pitchingAbbrWithName("K/9")}과 {pitchingAbbrWithName("BB/9")}로 탈삼진 능력과 제구
        성향을 봅니다. 가로축 {pitchingAbbrWithName("BB/9")}, 세로축 {pitchingAbbrWithName("K/9")},
        점 크기는 {pitchingAbbrWithName("IP")}이며 숫자는 시즌입니다. 점이 이동하는 방향으로
        시즌별 변화를 확인할 수 있습니다.
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart margin={{ top: 16, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="x"
            name="BB/9"
            label={{ value: "BB/9", position: "insideBottom", offset: -4 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="K/9"
            label={{ value: "K/9", angle: -90, position: "insideLeft" }}
          />
          <ZAxis type="number" dataKey="z" range={zRange} />
          <Tooltip content={<K9Bb9Tooltip />} />
          {data.length > 1 && (
            <Line
              data={data}
              dataKey="y"
              stroke="#9e9e9e"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              activeDot={false}
              legendType="none"
              isAnimationActive={false}
            />
          )}
          <Scatter data={data} fill="#0747a6" isAnimationActive={false}>
            <LabelList dataKey="season" position="top" fontSize={12} fill="#333" />
          </Scatter>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}