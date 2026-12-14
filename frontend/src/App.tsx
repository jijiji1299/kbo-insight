import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { BattingCompareLayout } from "@/pages/batting/BattingCompareLayout";
import { ComparePage } from "@/pages/ComparePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LeaderboardPage } from "@/pages/LeaderboardPage";
import { PlayerPage } from "@/pages/PlayerPage";
import { SeasonStatsPage } from "@/pages/SeasonStatsPage";
import { PitchingComparePage } from "@/pages/pitching/PitchingComparePage";
import { PitchingLeaderboardPage } from "@/pages/pitching/PitchingLeaderboardPage";
import { PitcherPlayerPage } from "@/pages/pitching/PitcherPlayerPage";
import { SeasonPitchingPage } from "@/pages/pitching/SeasonPitchingPage";
import { TeamComparePage } from "@/pages/TeamComparePage";
import { BattingPowerScatterPage } from "@/pages/BattingPowerScatterPage";
import { LegacyPlayerRedirect } from "@/routes/legacyRedirects";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route index element={<Navigate to="/batting" replace />} />
          <Route path="batting" element={<SeasonStatsPage />} />
          <Route path="batting/leaderboard" element={<LeaderboardPage />} />
          <Route path="batting/compare" element={<BattingCompareLayout />}>
            <Route index element={<ComparePage />} />
            <Route path="power" element={<BattingPowerScatterPage />} />
          </Route>
          <Route path="batting/players/:playerId" element={<PlayerPage />} />
          <Route
            path="batting/power-scatter"
            element={<Navigate to="/batting/compare/power" replace />}
          />
          <Route path="teams/compare" element={<TeamComparePage />} />
          <Route path="leaderboard" element={<Navigate to="/batting/leaderboard" replace />} />
          <Route path="compare" element={<Navigate to="/batting/compare" replace />} />
          <Route path="compare/teams" element={<Navigate to="/teams/compare" replace />} />
          <Route path="players/:playerId" element={<LegacyPlayerRedirect />} />
          <Route path="pitching" element={<SeasonPitchingPage />} />
          <Route path="pitching/leaderboard" element={<PitchingLeaderboardPage />} />
          <Route path="pitching/compare" element={<PitchingComparePage />} />
          <Route path="pitching/players/:playerId" element={<PitcherPlayerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}