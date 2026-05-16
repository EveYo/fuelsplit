export function FuelSplitLogo({ className }: { className?: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="FuelSplit logo"
      className={className}
    >
      <rect
        x="3"
        y="6"
        width="16"
        height="22"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M11 14h0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M19 12l4 4v8a3 3 0 0 1-3 3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="26" cy="11" r="2" fill="currentColor" />
      <path
        d="M7 22l4-4 4 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
