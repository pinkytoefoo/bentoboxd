"use client";

import Image from "next/image";
import { useState } from "react";

export function ProfileAvatar({
  image,
  name,
  size = 64,
}: {
  image: string | null;
  name: string;
  size?: number;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const safeImage =
    image &&
    (/^https:\/\//.test(image) ||
      /^data:image\/(png|jpeg|webp);base64,/.test(image));
  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-xl font-medium text-muted-foreground"
      style={{ width: size, height: size }}
    >
      {safeImage && image !== failedImage ? (
        <Image
          src={image}
          alt={`${name}'s avatar`}
          fill
          unoptimized
          className="object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : (
        <span className="normal-case" aria-label={`${name}'s avatar`}>
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </div>
  );
}
