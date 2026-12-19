"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const cards = [
  {
    name: "Dreamer",
    description:
      "Always asking “what if?”, the dreamer learns AI and machine learning skills at UTMIST workshops and applies it to exciting projects at the cutting edge",
    traits: ["curiosity", "creativity", "adaptability"],
    color: "bg-[#da6f6d]",
    art: "left-[53.83px] top-[6.05px] h-[315.345px] w-[251.639px]",
    shadow: "left-[49.05px] top-[23.57px] h-[317.139px] w-[253.071px]",
  },
  {
    name: "Explorer",
    description:
      "Venturing into the unknown, the explorer experiments with new ideas at UTMIST projects and shares with the tech community at hackathons and events",
    traits: ["innovation", "curiosity", "teamwork"],
    color: "bg-[#6eaf78]",
    art: "left-[84.02px] top-[20.37px] h-[315.333px] w-[213.053px]",
    shadow: "left-[72.88px] top-[31.51px] h-[315.333px] w-[213.053px]",
  },
  {
    name: "Tinkerer",
    description:
      "Turning ideas into reality, the tinkerer learns by building hands-on at UTMIST competitions and other tech events, and collaborating on projects",
    traits: ["intuition", "teamwork", "adaptability"],
    color: "bg-[#d88dc5]",
    art: "left-[85.61px] top-[-1.91px] h-[355.045px] w-[197.211px]",
    shadow: "left-[72.88px] top-[-0.32px] h-[355.045px] w-[197.211px]",
  },
];

export function MistyDeck() {
  const [turn, setTurn] = useState(0);
  const flipping = useRef(false);
  const reduceMotion = useReducedMotion();
  const current = turn % cards.length;
  const other = turn === 0 ? 1 : (turn - 1) % cards.length;
  const showingBack = turn % 2 === 1;

  return (
    <div className="relative h-[401px] w-[306px] shrink-0 scale-75 sm:scale-90 lg:scale-100">
      {["rotate-8", "rotate-4"].map((rotation) => (
        <div
          key={rotation}
          className={"absolute inset-0 rounded-[15px] border border-white bg-[#c8bcf1] shadow-md " + rotation}
        />
      ))}
      <button
        type="button"
        onClick={() => {
          if (flipping.current) return;
          flipping.current = !reduceMotion;
          setTurn((previous) => previous + 1);
        }}
        aria-label={"Show next Misty card, currently " + cards[current].name}
        className="ui-focus relative block h-full w-full cursor-pointer rounded-[15px] text-left font-sans leading-[0.96] tracking-[-0.04em] text-white perspective-[1200px] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-rotate-2"
      >
        <motion.span
          aria-hidden="true"
          className="block size-full transform-3d"
          initial={false}
          animate={{ rotateY: turn * 180 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.55, ease: "easeInOut" }}
          onAnimationComplete={() => { flipping.current = false; }}
        >
          <MistyCardFace index={showingBack ? other : current} active={!showingBack} />
          <MistyCardFace index={showingBack ? current : other} active={showingBack} back />
        </motion.span>
      </button>
    </div>
  );
}

function MistyCardFace({ index, active, back = false }: { index: number; active: boolean; back?: boolean }) {
  const card = cards[index];
  const name = card.name.toLowerCase();
  const asset = `/recruitment/${name}/${name}`;

  return (
    // WebKit can paint the mirrored face on top when both faces share a plane.
    <span className={"absolute inset-0 block overflow-hidden rounded-[15px] bg-white shadow-[3px_3px_3px_#0004] backface-hidden"
      + (active ? " z-10" : "") + (back ? " rotate-y-180" : "")}>
      <span className="absolute left-[12.42px] top-[12.42px]">
        {index === 0 && (
          <Image
            unoptimized
            src="/recruitment/dreamer/dreamer-base.svg"
            alt=""
            width={281.899}
            height={301.011}
            className="absolute"
          />
        )}
        <Image
          unoptimized
          src={asset + ".svg"}
          width={index ? 281.655 : 281.899}
          height={index ? 300.75 : 301.011}
          className="relative"
          alt=""
        />
      </span>
      <span className={`absolute opacity-20 ${card.shadow}`}>
        <Image
          unoptimized
          src={asset + "-shadow.png"}
          alt=""
          fill
          className="object-cover"
        />
      </span>
      <span className={`absolute ${card.art}`}>
        <Image
          unoptimized
          src={asset + ".png"}
          alt=""
          fill
          className="object-cover"
        />
      </span>
      <span className="absolute left-[259px] top-[285px] h-[22px] w-[27px] overflow-hidden">
        <Image
          unoptimized
          src="/recruitment/wordmark.png"
          width={73}
          height={22}
          className="max-w-none"
          alt=""
        />
      </span>
      <span className="absolute inset-x-[16px] top-[16px] flex justify-between text-[14.33px]">
        <span>
          COMMON
          <br />
          MISTY
        </span>
        UTMIST000{index + 1}
      </span>
      <span className="absolute bottom-[96px] left-[17px] origin-bottom-left -rotate-90 translate-x-[46px] text-[47.78px] font-bold uppercase tracking-[-0.04em]">
        {card.name}
      </span>
      <span className="absolute left-[16px] top-[323px] grid grid-cols-[137px_130px] gap-[11px] text-[11.14px] tracking-[-0.04em] text-[#3434c6]">
        <span>{card.description}</span>
        <span className="flex flex-col gap-2 pt-[8px] text-[9.55px]">
          {card.traits.map((trait, i) => (
            <span
              key={trait}
              className="flex h-[11px] items-center justify-between"
            >
              {trait}
              <span className="h-[5px] w-[76px] rounded-full bg-[var(--border)]">
                <span
                  className={`block h-full rounded-full ${card.color} ${(index === 0 && i === 0) || (index === 2 && i === 2) ? "w-full" : "w-5/6"}`}
                />
              </span>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
