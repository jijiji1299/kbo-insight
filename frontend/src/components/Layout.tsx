import { NavLink, Outlet } from "react-router-dom";

export function Layout() {
  return (
    <div className="layout">
      <header className="layout__header">
        <h1 className="layout__title">KBO Insight</h1>
        <p className="layout__subtitle">삼성 라이온즈 기록 (2024–2026)</p>
        <nav className="layout__nav">
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? "active" : "")}>
            대시보드
          </NavLink>
          <span className="layout__nav-divider">|</span>
          <NavLink end to="/batting" className={({ isActive }) => (isActive ? "active" : "")}>
            타자
          </NavLink>
          <NavLink to="/batting/leaderboard" className={({ isActive }) => (isActive ? "active" : "")}>
            타자 순위
          </NavLink>
          <NavLink to="/batting/compare" className={({ isActive }) => (isActive ? "active" : "")}>
            타자 비교
          </NavLink>
          <span className="layout__nav-divider">|</span>
          <NavLink end to="/pitching" className={({ isActive }) => (isActive ? "active" : "")}>
            투수
          </NavLink>
          <NavLink to="/pitching/leaderboard" className={({ isActive }) => (isActive ? "active" : "")}>
            투수 순위
          </NavLink>
          <NavLink to="/pitching/compare" className={({ isActive }) => (isActive ? "active" : "")}>
            투수 비교
          </NavLink>
          <span className="layout__nav-divider">|</span>
          <NavLink to="/teams/compare" className={({ isActive }) => (isActive ? "active" : "")}>
            구단 비교
          </NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}