import { NavLink, Outlet } from "react-router-dom";

export function BattingCompareLayout() {
  return (
    <>
      <h2 className="page-title">타자 비교</h2>
      <p className="muted">선수별 맞대결 비교와 구단 간 장타·생산력 분포를 볼 수 있습니다.</p>
      <nav className="compare-subnav" aria-label="타자 비교 하위">
        <NavLink end to="/batting/compare" className={({ isActive }) => (isActive ? "active" : "")}>
          선수별 비교
        </NavLink>
        <NavLink to="/batting/compare/power" className={({ isActive }) => (isActive ? "active" : "")}>
          장타×생산력
        </NavLink>
      </nav>
      <Outlet />
    </>
  );
}