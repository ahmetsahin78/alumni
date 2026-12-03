"use client";

import { useState } from "react";
import { avatarStyle, initials } from "@/lib/avatar";

interface AvatarProps {
  name: string;
  size?: number;
  /** Fotoğraf adresi (kullanıcının yüklediği ya da sunucunun verdiği Gravatar adresi) */
  src?: string | null;
}

/**
 * Kişi rozeti (DESIGN.md §6). Fotoğraf varsa fotoğraf; yüklenemezse
 * (ör. Gravatar'ı olmayan kişi için d=404) baş harfli rozete geri düşer.
 */
export default function Avatar({ name, size = 32, src }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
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
