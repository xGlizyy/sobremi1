"use client";

import Image from "next/image";

export default function Background() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-black">
      {/* Scaled up so the blurred edges are clipped outside the viewport */}
      <div className="absolute inset-0 scale-110">
        <Image
          src="/foto-fondo.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover blur-[10px]"
        />
      </div>

      {/* Darkening wash so text and glass panels stay readable over the photo */}
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/25 to-black/60" />
      <div className="absolute inset-0 bg-gradient-to-tr from-orange-950/25 via-transparent to-black/15" />

      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/70" />
    </div>
  );
}
