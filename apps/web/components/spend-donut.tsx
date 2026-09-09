export function SpendDonut({
  slices,
}: {
  slices: { label: string; value: number }[];
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  let acc = 0;
  const colors = ["#4ea2ff", "#3dd68c", "#f5a524", "#c084fc", "#f07178", "#8ea3bd"];
  const arcs = slices.map((slice, i) => {
    const start = total > 0 ? acc / total : 0;
    acc += slice.value;
    const end = total > 0 ? acc / total : 0;
    return { ...slice, start, end, color: colors[i % colors.length] };
  });


  return (
    <div className="mt-3 flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-36 w-36" role="img" aria-label={`Recorded monthly spend: $${total.toFixed(2)}`}>
        {arcs.map((a) => (
          <circle
            key={a.label}
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={a.color}
            strokeWidth="12"
            strokeDasharray={`${(a.end - a.start) * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
            strokeDashoffset={-a.start * 2 * Math.PI * 42}
            transform="rotate(-90 50 50)"
          />
        ))}
        <text x="50" y="52" textAnchor="middle" fill="#e7eef8" fontSize="12">
          ${total.toFixed(2)}
        </text>
      </svg>
      <ul className="space-y-1 text-xs">
        {arcs.map((a) => (
          <li key={a.label} className="flex justify-between gap-4">
            <span style={{ color: a.color }}>{a.label}</span>
            <span>{total > 0 ? Math.round((a.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
