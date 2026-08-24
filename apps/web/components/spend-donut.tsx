export function SpendDonut({
  slices,
}: {
  slices: { label: string; value: number }[];
}) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  const colors = ["#4ea2ff", "#3dd68c", "#f5a524", "#c084fc", "#f07178", "#8ea3bd"];
  const arcs = slices.map((slice, i) => {
    const start = acc / total;
    acc += slice.value;
    const end = acc / total;
    return { ...slice, start, end, color: colors[i % colors.length] };
  });

  function arc(start: number, end: number) {
    const s = 2 * Math.PI * start - Math.PI / 2;
    const e = 2 * Math.PI * end - Math.PI / 2;
    const large = end - start > 0.5 ? 1 : 0;
    const r = 42;
    const x1 = 50 + r * Math.cos(s);
    const y1 = 50 + r * Math.sin(s);
    const x2 = 50 + r * Math.cos(e);
    const y2 = 50 + r * Math.sin(e);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  }

  return (
    <div className="mt-3 flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-36 w-36">
        {arcs.map((a) => (
          <path
            key={a.label}
            d={arc(a.start, a.end)}
            fill="none"
            stroke={a.color}
            strokeWidth="12"
          />
        ))}
        <text x="50" y="52" textAnchor="middle" fill="#e7eef8" fontSize="12">
          ${total}
        </text>
      </svg>
      <ul className="space-y-1 text-xs">
        {arcs.map((a) => (
          <li key={a.label} className="flex justify-between gap-4">
            <span style={{ color: a.color }}>{a.label}</span>
            <span>{Math.round((a.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
