import { Navigate, useParams } from "react-router-dom";

export function LegacyPlayerRedirect() {
  const { playerId = "" } = useParams<{ playerId: string }>();
  return <Navigate to={`/batting/players/${playerId}`} replace />;
}