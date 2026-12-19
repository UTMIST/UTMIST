"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

import { IconButton } from "@/shared/ui";

const photos = [
  { src: "/careers/members.webp", alt: "UTMIST members holding club T-shirts" },
  { src: "/careers/mist.webp", alt: "Students gathered beside the Hack the MIST banner" },
  { src: "/careers/outdoor.webp", alt: "Team members at an outdoor club fair" },
  { src: "/careers/event.webp", alt: "The UTMIST team at a campus event" },
];

export default function CommunityPhotos() {
  const [paused, setPaused] = useState(false);

  return (
    <div role="group" aria-label="UTMIST community photos" data-home-reveal className="relative overflow-hidden py-4 sm:py-6">
      <div className="careers-reel" data-paused={paused}>
        {/* A second, decorative copy keeps the loop seamless across viewport sizes. */}
        {[false, true].map((duplicate) => (
          <div key={String(duplicate)} aria-hidden={duplicate} className="careers-reel__strip">
            {photos.map(({ src, alt }) => (
              <Image
                key={src}
                src={src}
                alt={duplicate ? "" : alt}
                width={640}
                height={384}
                loading={duplicate ? "lazy" : "eager"}
                sizes="(max-width: 639px) 80vw, 42vw"
                className="aspect-[5/3] w-full rounded-2xl object-cover sm:rounded-3xl"
              />
            ))}
          </div>
        ))}
      </div>
      <IconButton
        className="absolute right-4 bottom-8 shadow-md motion-reduce:hidden sm:right-6 sm:bottom-10"
        aria-label={paused ? "Resume photo carousel" : "Pause photo carousel"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </IconButton>
    </div>
  );
}
