interface SeasonSelectProps {
  seasons: number[];
  value: number;
  onChange: (year: number) => void;
  id?: string;
}

export function SeasonSelect({ seasons, value, onChange, id = "season" }: SeasonSelectProps) {
  return (
    <label htmlFor={id}>
      시즌
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {seasons.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  );
}