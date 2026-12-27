// Small decorative glyphs. The adjacent text is always the accessible label.
const paths = {
  demo: "M4.25 7.25h11.5l-.85 8.25a1.5 1.5 0 0 1-1.5 1.35H6.6a1.5 1.5 0 0 1-1.5-1.35l-.85-8.25Z M7.25 7.25V5.75a2.75 2.75 0 0 1 5.5 0v1.5",
  seeker: "M7.25 2.5h5.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-5.5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z M8.5 14.75h3",
  dashboard: "M4.5 3.75h11a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-8.5a2 2 0 0 1 2-2Z M2.5 7.5h15 M7.25 7.5v8.75",
  extension: "M5 5.5h2.5a1.75 1.75 0 1 1 3 0H13a1.5 1.5 0 0 1 1.5 1.5v2.5a1.75 1.75 0 1 1 0 3V15a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5Z",
  right: "M3.5 10h13m-5-5 5 5-5 5",
  down: "M10 3.5v13m-5-5 5 5 5-5",
  external: "M5 15 15 5M6 5h9v9",
  check: "m4 10.5 4 4L16 6",
  globe: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM2 10h16M10 2c4.4 4 4.4 12 0 16C5.6 14 5.6 6 10 2Z",
  up: "M10 16.5v-13m-5 5 5-5 5 5",
  retry: "M3.5 9a6.6 6.6 0 1 1 1.6 5.3M3.5 4.3V9h4.7",
  store: "M3.5 10v7h13v-7M2 8l2-5h12l2 5a2.66 2.66 0 0 1-5.33 0 2.67 2.67 0 0 1-5.34 0A2.66 2.66 0 0 1 2 8ZM8 17v-4.5h4V17",
};

export default function SiteIcon({ name, size = 20, className }: {
  name: keyof typeof paths;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
