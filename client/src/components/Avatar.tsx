import { avatarStyle, initials } from "@/lib/avatar";

interface AvatarProps {
  name: string;
  size?: number;
  src?: string | null;
}

/** Baş harfli kişi rozeti; fotoğraf varsa fotoğraf (DESIGN.md §6). */
export default function Avatar({ name, size = 32, src }: AvatarProps) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), ...avatarStyle(name) }}
    >
      {initials(name)}
    </span>
  );
}
