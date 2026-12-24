/** Side-view silhouettes; stored body-type values and accessible labels stay unchanged. */
const silhouettes: Record<string, { body: string; windows: string }> = {
  citadine: {
    body: "M5 25 8 19 19 17 29 8 48 8 57 13 61 24 61 30H5Z",
    windows: "M23 17 31 10H39V17ZM42 10H48L54 14 55 17H42Z",
  },
  compact: {
    body: "M4 25 8 20 21 17 31 9H51L60 16 64 24V30H4Z",
    windows: "M25 17 33 11H42V17ZM45 11H50L57 17H45Z",
  },
  berline: {
    body: "M3 25 7 20 21 17 31 9H48L59 17 69 20 71 26V30H3Z",
    windows: "M25 17 33 11H41V17ZM44 11H47L55 17H44Z",
  },
  suv: {
    body: "M3 24 6 17 18 15 27 5H54L65 12 68 22V30H3Z",
    windows: "M22 15 29 8H38V15ZM41 8H51V15H41ZM54 9 61 14V15H54Z",
  },
  break: {
    body: "M3 25 7 20 20 17 30 8H61L67 18 70 25V30H3Z",
    windows: "M24 17 32 10H40V17ZM43 10H51V17H43ZM54 10H59L63 17H54Z",
  },
  coupe: {
    body: "M3 26 7 21 21 18 33 11H46L59 18 69 21 71 27V30H3Z",
    windows: "M26 18 35 13H42V18ZM45 13 54 18H45Z",
  },
  cabriolet: {
    body: "M3 26 7 21 22 18 29 11 32 12 29 18H55L58 16 67 20 71 26V30H3Z",
    windows: "M24 18 29 13 30 13 27 18Z",
  },
  monospace: {
    body: "M4 25 8 19 17 15 27 5H57L66 12 69 24V30H4Z",
    windows: "M21 16 29 8H37V16ZM40 8H50V16H40ZM53 8H56L62 13V16H53Z",
  },
  utilitaire: {
    body: "M3 25 7 17 17 14 25 5H65L69 11V30H3Z",
    windows: "M20 15 27 8H35V16H20Z",
  },
  pickup: {
    body: "M3 25 6 18 18 15 27 6H43L49 15H69V30H3Z",
    windows: "M22 15 29 9H35V15ZM38 9H41L45 15H38Z",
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
        viewBox="0 0 74 40"
        className="h-7 w-14 shrink-0 text-muted-foreground"
        fill="none"
      >
        <path d={shape.body} fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        <path d={shape.windows} fill="currentColor" fillOpacity="0.7" />
        <path d="M8 24H65M37 20H40" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M4 23H8M65 22H68" stroke="currentColor" strokeWidth="2" />
        {[16, 57].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="30" r="5.5" fill="var(--popover)" stroke="currentColor" strokeWidth="2.5" />
            <circle cx={cx} cy="30" r="2" fill="currentColor" />
          </g>
        ))}
      </svg>
    </span>
  );
}