/** AlumniTrack işareti: Beyazıt kapısının kemeri ve altından geçen yol (brand.md §5). */
export default function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-accent"
    >
      <path d="M4 22V10.5a8 8 0 0 1 16 0V22" />
      <path d="M12 22v-9" />
      <path d="M8.5 22l1.5-5M15.5 22l-1.5-5" />
    </svg>
  );
}
