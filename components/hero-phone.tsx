'use client';

import { CyberEye } from '@/components/cyber-eye';
import type { SyncedPointer } from '@/hooks/use-synced-pointer';

interface HeroPhoneProps {
  protectedMode: boolean;
  pointer: SyncedPointer;
  scrollProgress?: number;
}

export function HeroPhone({ protectedMode, pointer, scrollProgress = 0 }: HeroPhoneProps) {
  // Subtle 3D cursor tilt + gentle scroll-driven lift & scale matching BlackPlus hero choreography
  const tiltX = -pointer.y * 4.5;
  const tiltY = pointer.x * 5.5;
  const shiftX = pointer.x * 8;
  const shiftY = pointer.y * 6;
  const scrollLiftY = -scrollProgress * 90;
  const scrollScale = 1 - scrollProgress * 0.06;

  return (
    <div
      className="animate-phone-in relative mx-auto w-[290px] select-none will-change-transform sm:w-[298px]"
      style={{
        transform: `perspective(1200px) translate3d(${shiftX}px, ${shiftY + scrollLiftY}px, 0) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(${scrollScale})`,
      }}
    >
      {/* BlackPlus-style soft pure-black backdrop shadow dimming the sticky headline directly behind the phone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 top-16 bottom-12 -z-10 rounded-full bg-black opacity-95 blur-[64px]"
      />

      {/* Side hardware buttons (left silent + volume, right power) */}
      <span
        aria-hidden="true"
        className="absolute -left-[2.5px] top-[106px] h-7 w-[2.5px] rounded-l-sm bg-[#3a414b]"
      />
      <span
        aria-hidden="true"
        className="absolute -left-[2.5px] top-[152px] h-11 w-[2.5px] rounded-l-sm bg-[#3a414b]"
      />
      <span
        aria-hidden="true"
        className="absolute -left-[2.5px] top-[208px] h-11 w-[2.5px] rounded-l-sm bg-[#3a414b]"
      />
      <span
        aria-hidden="true"
        className="absolute -right-[2.5px] top-[172px] h-16 w-[2.5px] rounded-r-sm bg-[#3a414b]"
      />

      {/* Outer Space Black metallic rim (295 x 600 BlackPlus proportions) */}
      <div className="relative rounded-[56px] bg-gradient-to-b from-[#525a66] via-[#252a32] to-[#3c434d] p-[2px] shadow-[0_36px_100px_rgba(0,0,0,0.95)]">
        {/* Inner black bezel */}
        <div className="rounded-[54px] bg-[#050608] p-[11px]">
          {/* Pure Black iPhone Screen — ONLY CyberEye inside */}
          <div className="relative flex h-[564px] w-full flex-col items-center justify-center overflow-hidden rounded-[43px] border border-white/[0.06] bg-[#000000] px-3 sm:h-[578px]">
            {/* Subtle top glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/[0.045] to-transparent"
            />

            {/* Dynamic Island hardware cutout */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-3.5 z-10 flex h-[24px] w-[90px] -translate-x-1/2 items-center justify-end rounded-full bg-[#090b0f] px-2.5 ring-1 ring-white/[0.06]"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[#131a26] ring-1 ring-[#223047]" />
            </div>

            {/* ONLY CyberEye inside the screen with synced cursor movement */}
            <div className="relative z-10 w-full">
              <CyberEye
                protectedMode={protectedMode}
                pointer={pointer}
                className="!w-full"
              />
            </div>

            {/* Minimal bottom hardware home bar */}
            <span
              aria-hidden="true"
              className="absolute bottom-2.5 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-white/25"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
