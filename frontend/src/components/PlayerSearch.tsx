import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";

interface PlayerSearchProps {
  /** 예: `/batting/players`, `/pitching/players` */
  playersBasePath?: string;
}

export function PlayerSearch({ playersBasePath = "/batting/players" }: PlayerSearchProps) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (!trimmed) return;
    const path = /^\d+$/.test(trimmed)
      ? `${playersBasePath}/${trimmed}`
      : `${playersBasePath}/${encodeURIComponent(trimmed)}`;
    navigate(path);
  }

  return (
    <form className="toolbar" onSubmit={onSubmit}>
      <label>
        선수 검색
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="예: 원태인"
        />
      </label>
      <button type="submit">이동</button>
    </form>
  );
}