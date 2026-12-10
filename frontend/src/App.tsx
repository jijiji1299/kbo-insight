import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ComparePage } from "@/pages/ComparePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LeaderboardPage } from "@/pages/LeaderboardPage";
import { PlayerPage } from "@/pages/PlayerPage";
import { SeasonStatsPage } from "@/pages/SeasonStatsPage";
import { PitchingComparePage } from "@/pages/pitching/PitchingComparePage";
import { PitchingLeaderboardPage } from "@/pages/pitching/PitchingLeaderboardPage";
import { PitcherPlayerPage } from "@/pages/pitching/PitcherPlayerPage";
import { SeasonPitchingPage } from "@/pages/pitching/SeasonPitchingPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route index element={<SeasonStatsPage />} />
          <Route path="players/:playerName" element={<PlayerPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="pitching" element={<SeasonPitchingPage />} />
          <Route path="pitching/leaderboard" element={<PitchingLeaderboardPage />} />
          <Route path="pitching/compare" element={<PitchingComparePage />} />
          <Route path="pitching/players/:playerName" element={<PitcherPlayerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}