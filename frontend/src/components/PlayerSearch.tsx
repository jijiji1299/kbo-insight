import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";

export function PlayerSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (!trimmed) return;
    navigate(`/players/${encodeURIComponent(trimmed)}`);
  }

  return (
    <form className="toolbar" onSubmit={onSubmit}>
      <label>
        선수 검색
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="예: 구자욱"
        />
      </label>
      <button type="submit">이동</button>
    </form>
  );
}