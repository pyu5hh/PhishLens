'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { SyncedPointer } from '@/hooks/use-synced-pointer';

interface CyberEyeProps {
  protectedMode: boolean;
  pointer?: SyncedPointer;
  pupilRef?: RefObject<SVGGElement>;
  className?: string;
}

interface Point {
  x: number;
  y: number;
}

const EYE_CONTOUR =
  'M 34 126 C 54 114, 96 64, 164 62 C 228 60, 268 98, 288 122 C 266 154, 224 182, 160 182 C 102 182, 60 152, 34 126 Z';

export function CyberEye({ protectedMode, pointer, pupilRef, className = '' }: CyberEyeProps) {
  const eyeRef = useRef<HTMLDivElement>(null);
  const target = useRef<Point>({ x: 0, y: 0 });
  const current = useRef<Point>({ x: 0, y: 0 });
  const [localPupil, setLocalPupil] = useState<Point>({ x: 0, y: 0 });

  const irisFibers = useMemo(() => {
    const count = 42;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const innerR = i % 2 === 0 ? 19 : 23;
      const outerR = i % 3 === 0 ? 45 : 42;
      return {
        x1: 162 + Math.cos(angle) * innerR,
        y1: 122 + Math.sin(angle) * innerR,
        x2: 162 + Math.cos(angle) * outerR,
        y2: 122 + Math.sin(angle) * outerR,
        opacity: i % 3 === 0 ? 0.44 : 0.24,
        width: i % 4 === 0 ? 1.15 : 0.7,
      };
    });
  }, []);

  useEffect(() => {
    if (pointer || pupilRef) return;
    const eye = eyeRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.current = { x: 0, y: 0 };

    if (reducedMotion) {
      setLocalPupil({ x: 0, y: 0 });
      return;
    }

    const trackPointer = (clientX: number, clientY: number) => {
      if (protectedMode || !eye) return;
      const bounds = eye.getBoundingClientRect();
      const centerX = bounds.left + bounds.width / 2;
      const centerY = bounds.top + bounds.height / 2;
      const deltaX = clientX - centerX;
      const deltaY = clientY - centerY;
      const angle = Math.atan2(deltaY, deltaX);
      const distance = Math.min(1, Math.hypot(deltaX, deltaY) / (bounds.width * 0.65));
      target.current = {
        x: Math.cos(angle) * distance * 26,
        y: Math.sin(angle) * distance * 11,
      };
    };

    const handleMouseMove = (event: MouseEvent) => trackPointer(event.clientX, event.clientY);
    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) trackPointer(touch.clientX, touch.clientY);
    };

    const animate = () => {
      current.current.x += (target.current.x - current.current.x) * 0.12;
      current.current.y += (target.current.y - current.current.y) * 0.12;
      setLocalPupil({ x: current.current.x, y: current.current.y });
      frame = window.requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    let frame = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.cancelAnimationFrame(frame);
    };
  }, [protectedMode, pointer, pupilRef]);

  const pupil = pointer
    ? { x: pointer.x * 24, y: pointer.y * 10 }
    : localPupil;

  const irisOuter = protectedMode ? '#1e4a31' : '#632622';
  const irisMid = protectedMode ? '#3f8f5f' : '#b24b43';
  const irisInner = protectedMode ? '#7ecba0' : '#df897b';
  const fiberColor = protectedMode ? '#b9ebd0' : '#f4c3b8';
  const lidStroke = protectedMode ? '#7ea38c' : '#a8b0bc';

  return (
    <div
      ref={eyeRef}
      className={`cyber-eye ${protectedMode ? 'is-protected' : ''} ${className}`}
      aria-label="Interactive human-style tracking eye"
    >
      <svg viewBox="0 0 320 240" className="h-full w-full overflow-visible" role="img">
        <defs>
          <clipPath id="human-eye-clip">
            <path d={EYE_CONTOUR} />
          </clipPath>

          {/* Realistic curved sclera shading balanced for dark mode */}
          <radialGradient id="sclera-grad" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="#f3f5f7" />
            <stop offset="68%" stopColor="#dfe4ea" />
            <stop offset="100%" stopColor="#aeb6c2" />
          </radialGradient>

          {/* Upper eyelid cast shadow inside the eye */}
          <linearGradient id="lid-shadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090b0f" stopOpacity="0.46" />
            <stop offset="48%" stopColor="#090b0f" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#090b0f" stopOpacity="0" />
          </linearGradient>

          {/* Layered human iris gradient */}
          <radialGradient id="iris-base" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#090b0f" />
            <stop offset="34%" stopColor={irisInner} />
            <stop offset="68%" stopColor={irisMid} />
            <stop offset="90%" stopColor={irisOuter} />
            <stop offset="100%" stopColor="#0d1216" />
          </radialGradient>

          {/* Subtle warm inner-corner caruncle */}
          <radialGradient id="caruncle-grad" cx="35%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#c9857d" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#c9857d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="eye-blink" style={{ transformOrigin: '160px 122px' }}>
          {/* Subtle upper eyelid crease */}
          <path
            d="M 54 96 C 102 44, 218 42, 272 94"
            fill="none"
            stroke={lidStroke}
            strokeOpacity="0.28"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Sclera base */}
          <path d={EYE_CONTOUR} fill="url(#sclera-grad)" />

          {/* Everything inside the eye clipped cleanly to the eyelids */}
          <g clipPath="url(#human-eye-clip)">
            {/* Subtle inner tear duct hint */}
            <ellipse cx="44" cy="126" rx="18" ry="12" fill="url(#caruncle-grad)" />

            {/* Moving Iris + Pupil */}
            <g
              ref={pupilRef}
              style={pupilRef ? undefined : { transform: `translate(${pupil.x}px, ${pupil.y}px)` }}
            >
              {/* Soft outer limbal halo */}
              <circle cx="162" cy="122" r="49" fill={irisOuter} fillOpacity="0.24" />

              {/* Main Iris disc */}
              <circle cx="162" cy="122" r="46" fill="url(#iris-base)" />

              {/* Fine radial human iris fibers */}
              <g>
                {irisFibers.map((fiber, idx) => (
                  <line
                    key={idx}
                    x1={fiber.x1}
                    y1={fiber.y1}
                    x2={fiber.x2}
                    y2={fiber.y2}
                    stroke={fiberColor}
                    strokeOpacity={fiber.opacity}
                    strokeWidth={fiber.width}
                    strokeLinecap="round"
                  />
                ))}
              </g>

              {/* Inner collarette ring */}
              <circle
                cx="162"
                cy="122"
                r="26"
                fill="none"
                stroke={irisInner}
                strokeOpacity="0.55"
                strokeWidth="1.4"
                strokeDasharray="3 2.5"
              />

              {/* Outer dark limbal ring */}
              <circle
                cx="162"
                cy="122"
                r="45.5"
                fill="none"
                stroke="#090b0f"
                strokeOpacity="0.82"
                strokeWidth="2.4"
              />

              {/* Deep pupil */}
              <circle
                cx="162"
                cy="122"
                r={protectedMode ? 17 : 20}
                fill="#07090c"
                style={{ transition: 'r 350ms ease' }}
              />

              {/* Realistic wet corneal catchlights */}
              <ellipse
                cx="148"
                cy="108"
                rx="7.5"
                ry="5.2"
                transform="rotate(-24 148 108)"
                fill="#ffffff"
                fillOpacity="0.92"
              />
              <circle cx="176" cy="134" r="2.8" fill="#ffffff" fillOpacity="0.55" />
            </g>

            {/* Cast shadow from the upper eyelid */}
            <path
              d="M 24 58 L 298 58 L 298 118 C 230 92, 100 92, 24 120 Z"
              fill="url(#lid-shadow)"
            />
          </g>

          {/* Lower waterline contour */}
          <path
            d="M 34 126 C 60 152, 102 182, 160 182 C 224 182, 266 154, 288 122"
            fill="none"
            stroke={lidStroke}
            strokeOpacity="0.4"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Sculpted upper lash line */}
          <path
            d="M 34 126 C 54 114, 96 64, 164 62 C 228 60, 268 98, 288 122"
            fill="none"
            stroke={lidStroke}
            strokeOpacity="0.72"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Subtle lower lid soft crease */}
          <path
            d="M 88 184 C 132 195, 198 194, 244 176"
            fill="none"
            stroke={lidStroke}
            strokeOpacity="0.18"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
