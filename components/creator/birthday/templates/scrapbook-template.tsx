"use client";

import { Heart, Sparkles } from "lucide-react";

type ScrapbookTemplateProps = {
  recipient: string;
  nickname: string;
  age: string;
  sender: string;
  letter: string;
  photos?: string[]; // preview URLs (blob: or https:)
};

// Fixed class strings so Tailwind can see them
const tilts = ["-rotate-2", "rotate-2", "-rotate-1"];

export default function ScrapbookTemplate({
  recipient,
  nickname,
  age,
  sender,
  letter,
  photos = [],
}: ScrapbookTemplateProps) {
  const displayName = nickname || recipient || "Someone Special";

  const [heroPhoto, ...restPhotos] = photos;
  const extraPhotos = restPhotos.slice(0, 3);
  const hiddenCount = restPhotos.length - extraPhotos.length;

  return (
    <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl bg-[#F5EBDD] p-5 text-[#493C35] shadow-xl">
      {/* Decorative background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: "radial-gradient(#B9A58F 0.7px, transparent 0.7px)",
          backgroundSize: "12px 12px",
        }}
      />

      <div className="relative">
        {/* Top label */}
        <div className="mb-6 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em]">
            A little something for you
          </span>
          <Heart size={17} className="fill-[#D99DA0] text-[#D99DA0]" />
        </div>

        {/* Main title */}
        <div className="mb-6 text-center">
          <p className="mb-2 font-serif text-sm italic text-[#A47D70]">
            Today is all about
          </p>

          <h1 className="font-serif text-4xl leading-tight">{displayName}</h1>

          <p className="mt-3 text-xs uppercase tracking-[0.3em] text-[#A47D70]">
            Happy Birthday
          </p>

          {age && (
            <p className="mt-2 font-serif text-lg italic">Chapter {age}</p>
          )}
        </div>

        {/* Main photo (or placeholder) */}
        <div className="relative mx-auto mb-5 w-[85%] rotate-[-2deg] bg-white p-3 pb-8 shadow-md">
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#E8DCD0]">
            {heroPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={heroPhoto}
                alt="A favorite memory"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="text-center text-[#A58F7D]">
                <Sparkles size={25} className="mx-auto mb-2" />
                <p className="text-xs">Your favorite memories go here</p>
              </div>
            )}
          </div>

          <p className="absolute bottom-2 left-0 w-full text-center font-serif text-sm italic text-[#806D60]">
            A memory worth keeping ♡
          </p>

          {/* Tape */}
          <div className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 rotate-2 bg-[#D9BDA0]/70" />
        </div>

        {/* More photos */}
        {extraPhotos.length > 0 && (
          <div className="mx-auto mb-7 flex w-[92%] justify-center gap-2">
            {extraPhotos.map((src, index) => {
              const isLast = index === extraPhotos.length - 1;

              return (
                <div
                  key={src}
                  className={`relative w-[30%] bg-white p-1.5 pb-4 shadow-sm ${tilts[index % tilts.length]}`}
                >
                  <div className="relative aspect-square overflow-hidden bg-[#E8DCD0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Memory ${index + 2}`}
                      className="h-full w-full object-cover"
                    />
                    {isLast && hiddenCount > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#493C35]/55 text-sm font-semibold text-white">
                        +{hiddenCount}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {extraPhotos.length === 0 && <div className="mb-2" />}

        {/* Birthday message */}
        <div className="relative mb-5 rotate-[1deg] bg-[#FFFDF7] p-5 shadow-sm">
          <p className="mb-3 font-serif text-lg italic">Dear {displayName},</p>

          <p className="whitespace-pre-wrap text-sm leading-7 text-[#66564C]">
            {letter ||
              "Another year, another chapter, and so many memories still waiting to happen. I hope your day is as wonderful as you are."}
          </p>

          <div className="mt-5 text-right">
            <p className="font-serif text-sm italic">With love,</p>
            <p className="font-serif text-lg">
              {sender || "Someone who loves you"}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 text-center">
          <p className="font-serif text-sm italic text-[#A47D70]">
            Made with love, just for you.
          </p>
          <Heart
            size={14}
            className="mx-auto mt-2 fill-[#D99DA0] text-[#D99DA0]"
          />
        </div>
      </div>
    </div>
  );
}