export function LoadingState({ label = "불러오는 중…" }: { label?: string }) {
  return <div className="state-box">{label}</div>;
}

export function ErrorState({ message }: { message: string }) {
  return <div className="state-box state-box--error">{message}</div>;
}

export function EmptyState({ message = "데이터가 없습니다." }: { message?: string }) {
  return <div className="state-box">{message}</div>;
}