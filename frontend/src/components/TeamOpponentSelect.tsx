interface TeamOpponentSelectProps {
  teams: string[];
  value: string;
  onChange: (team: string) => void;
  disabled?: boolean;
}

export function TeamOpponentSelect({
  teams,
  value,
  onChange,
  disabled,
}: TeamOpponentSelectProps) {
  return (
    <label>
      상대 구단
      <select
        value={value}
        disabled={disabled || teams.length === 0}
        onChange={(e) => onChange(e.target.value)}
      >
        {teams.length === 0 ? (
          <option value="">—</option>
        ) : (
          teams.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))
        )}
      </select>
    </label>
  );
}