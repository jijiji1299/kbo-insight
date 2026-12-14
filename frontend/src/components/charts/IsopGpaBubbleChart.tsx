import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { teamBrandColor } from "@/constants/teamColors";
import { fmtAvg, toNum } from "@/utils/format";
import type { BattingStat } from "@/types/batting";
import { battingPlayerPath, playerLabel } from "@/utils/playerDisplay";
import { battingAbbrWithName } from "@/utils/battingGlossary";

export interface IsopGpaBubblePoint {
  id: number;
  name: string;
  team: string;
  season: number;
  x: number;
  y: number;
  z: number;
  pa: number;
  isop: number;
  gpa: number;
  avg: number | null;
  hr: number;
  rbi: number;
  color: string;
  playerPath: string;
}

function toPoint(stat: BattingStat): IsopGpaBubblePoint | null {
  const x = toNum(stat.isop);
  const y = toNum(stat.gpa);
  if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  const pa = stat.pa;
  const z = pa > 0 ? pa : 1;
  return {
    id: stat.id,
    name: playerLabel(stat),
    team: stat.team_name,
    season: stat.season_year,
    x,
    y,
    z,
    pa,
    isop: x,
    gpa: y,
    avg: toNum(stat.avg),
    hr: stat.hr,
    rbi: stat.rbi,
    color: teamBrandColor(stat.team_name),
    playerPath: battingPlayerPath(stat),
  };
}

function PowerTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: IsopGpaBubblePoint }[];
}) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div>
        <Link to={p.playerPath}>{p.name}</Link>
      </div>
      <div>구단: {p.team}</div>
      <div>시즌: {p.season}</div>
      <div>타석(PA): {p.pa}</div>
      <div>ISOP: {fmtAvg(p.isop)}</div>
      <div>GPA: {fmtAvg(p.gpa)}</div>
      <div>타율(AVG): {p.avg == null ? "-" : fmtAvg(p.avg)}</div>
      <div>홈런(HR): {p.hr}</div>
      <div>타점(RBI): {p.rbi}</div>
    </div>
  );
}

interface IsopGpaBubbleChartProps {
  stats: BattingStat[];
}

export function IsopGpaBubbleChart({ stats }: IsopGpaBubbleChartProps) {
  const points = stats.map(toPoint).filter((p): p is IsopGpaBubblePoint => p != null);

  const meanIsop =
    points.length > 0 ? points.reduce((s, p) => s + p.x, 0) / points.length : 0;
  const meanGpa =
    points.length > 0 ? points.reduce((s, p) => s + p.y, 0) / points.length : 0;

  const teams = [...new Set(points.map((p) => p.team))].map((name) => ({
    name,
    color: teamBrandColor(name),
    data: points.filter((p) => p.team === name),
  }));

  return (
    <div className="chart-box">
      <h3 className="chart-box__title">장타력(ISOP) × 타격 생산력(GPA)</h3>
      <p className="chart-box__hint">
        가로축 {battingAbbrWithName("ISOP")}, 세로축 {battingAbbrWithName("GPA")}, 점 크기는{" "}
        {battingAbbrWithName("PA")}입니다. 점선은 목록 평균이며, 사분면별로 장타·생산 조합을 볼 수
        있습니다.
      </p>
      {points.length === 0 ? (
        <p className="muted">조건에 맞는 선수가 없습니다.</p>
      ) : (
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 12, right: 24, bottom: 8, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="x"
              name="ISOP"
              tickFormatter={(v) => Number(v).toFixed(3)}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="GPA"
              tickFormatter={(v) => Number(v).toFixed(3)}
            />
            <ZAxis type="number" dataKey="z" range={[80, 620]} name="PA" />
            <Tooltip content={<PowerTooltip />} />
            <ReferenceLine
              x={meanIsop}
              stroke="#7a8794"
              strokeDasharray="5 4"
              label={{ value: "ISOP 평균", position: "insideTopRight", fontSize: 10 }}
            />
            <ReferenceLine
              y={meanGpa}
              stroke="#7a8794"
              strokeDasharray="5 4"
              label={{ value: "GPA 평균", position: "insideTopLeft", fontSize: 10 }}
            />
            <Legend />
            {teams.map((t) =>
              t.data.length > 0 ? (
                <Scatter key={t.name} name={t.name} data={t.data} fill={t.color} />
              ) : null,
            )}
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}