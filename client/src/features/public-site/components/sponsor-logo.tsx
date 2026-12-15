"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type SponsorLogoProps = {
  src?: ImageProps["src"];
  name: string;
  alt?: string | null;
};

export default function SponsorLogo({ src, name, alt }: SponsorLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <span className="text-center text-sm leading-tight [overflow-wrap:anywhere]">{name}</span>;
  }

  return (
    <span className="sponsors-redesign-logo-frame relative block aspect-square overflow-hidden rounded-sm bg-white">
      <Image src={src} alt={alt?.trim() || name} fill onError={() => setFailed(true)}
        sizes="(min-width: 1024px) 10vw, (min-width: 640px) 14vw, 27vw"
        unoptimized={typeof src === "string"} className="object-contain p-2" />
    </span>
  );
}
