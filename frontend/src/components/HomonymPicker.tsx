import type { PlayerAmbiguousDetail, PlayerCandidate } from "@/types/player";

type HomonymPickerProps = {
  detail: PlayerAmbiguousDetail;
  onPick: (candidate: PlayerCandidate) => void;
};

export function HomonymPicker({ detail, onPick }: HomonymPickerProps) {
  return (
    <div className="state-box homonym-picker" role="region" aria-label="동명이인 선택">
      <p className="homonym-picker__message">{detail.message}</p>
      <p className="muted homonym-picker__query">
        검색어: <strong>{detail.query}</strong>
      </p>
      <ul className="homonym-picker__list">
        {detail.candidates.map((c) => (
          <li key={c.id}>
            <button type="button" className="secondary homonym-picker__choice" onClick={() => onPick(c)}>
              {c.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}