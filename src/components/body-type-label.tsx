/** Modern side profiles; stored body-type values and accessible labels stay unchanged. */
const silhouettes: Record<string, { body: string; windows: string }> = {
  citadine: {
    body: "M8 29V20Q8 17 11 16L17 8Q19 6 23 6H43Q48 6 51 10L58 17 69 19Q74 20 75 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M16 16 21 9H31V16ZM34 9H42Q46 9 49 12L53 16H34Z",
  },
  compact: {
    body: "M5 29V21L8 18 15 8Q17 6 22 6H43Q48 6 52 10L61 17 73 20 77 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M14 16 19 9H31V16ZM34 9H42Q46 9 49 12L55 16H34Z",
  },
  berline: {
    body: "M3 29V23Q3 20 7 19L17 17 27 9Q30 7 35 7H47Q51 7 54 10L64 17 75 19Q79 20 80 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M22 17 30 10H38V17ZM41 10H47Q49 10 51 12L57 17H41Z",
  },
  suv: {
    body: "M4 29V16L9 6Q10 4 14 4H47Q51 4 54 8L62 15 74 18Q79 19 79 24V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M10 14 14 7H23V14ZM26 7H37V14H26ZM40 7H47L55 14H40Z",
  },
  break: {
    body: "M3 29V20L8 8Q9 6 13 6H46Q50 6 53 9L63 17 75 19Q79 20 80 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M9 16 12 9H23V16ZM26 9H37V16H26ZM40 9H46L56 16H40Z",
  },
  coupe: {
    body: "M3 29V24Q3 21 7 20L18 18 31 11Q35 9 40 9H46Q51 9 55 13L63 18 76 21 80 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M25 18 34 12H41V18ZM44 12H46Q49 12 52 15L56 18H44Z",
  },
  cabriolet: {
    body: "M3 29V23L7 20 19 18 23 16H44L50 9 53 10 57 18 75 20Q79 21 80 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M46 18 51 12 54 18ZM25 16V13H30V16ZM36 16V13H41V16Z",
  },
  monospace: {
    body: "M4 29V12L7 5Q8 3 12 3H44Q49 3 53 8L66 17 75 20Q79 21 79 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M10 15V7H23V15ZM26 6H38V15H26ZM41 6H44Q47 6 50 10L56 15H41Z",
  },
  utilitaire: {
    body: "M4 29V7Q4 3 8 3H49Q52 3 54 7L63 17 73 19Q78 20 79 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M39 6H48Q50 6 51 9L57 16H39Z",
  },
  pickup: {
    body: "M3 29V16H27V6Q27 4 30 4H46Q49 4 52 8L59 16 74 18Q79 19 80 25V29H68Q67 22 61 22T54 29H25Q24 22 18 22T11 29Z",
    windows: "M30 7H37V15H30ZM40 7H46L53 15H40Z",
  },
};

export function BodyTypeLabel({ value, label }: { value: string; label: string }) {
  const shape = silhouettes[value === "pick-up" ? "pickup" : value] ?? silhouettes["berline"]!;
  return (
    <span className="inline-flex max-w-full items-center gap-3 align-middle">
      <span className="min-w-0 truncate">{label}</span>
      <svg
        data-testid={`body-icon-${value}`}
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 84 40"
        className="h-7 w-16 shrink-0 text-foreground/75"
        fill="none"
      >
        <path d={shape.body} fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={shape.windows} fill="currentColor" fillOpacity="0.8" />
        <path d="M28 27H51M35 20H39" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M5 21H9M74 22H78" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {[18, 61].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="29" r="5" fill="currentColor" />
            <circle cx={cx} cy="29" r="2.5" fill="var(--background)" />
            <circle cx={cx} cy="29" r="1" fill="currentColor" />
          </g>
        ))}
      </svg>
    </span>
  );
}