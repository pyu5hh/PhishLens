'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface GlobeDot extends Vec3 {
  isLand: boolean;
}

interface Hotspot extends Vec3 {
  pulseOffset: number;
}

interface AttackArc {
  from: number;
  to: number;
  progress: number;
  speed: number;
}

interface ThreatGlobeProps {
  fullSphere?: boolean;
  interactive?: boolean;
  className?: string;
}

function latLngToVec3(latDeg: number, lngDeg: number): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lng = (lngDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lng),
    y: Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lng),
  };
}

// Simplified continental polygons [lat, lng] for recognizable 3D Earth landmasses
const CONTINENTS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  // North America
  [
    [70, -162], [71, -135], [68, -100], [62, -78], [53, -56], [45, -60],
    [40, -73], [32, -80], [25, -80], [29, -85], [29, -95], [22, -97],
    [16, -88], [9, -79], [11, -85], [16, -95], [23, -106], [32, -117],
    [40, -124], [49, -125], [58, -137], [60, -150], [64, -165],
  ],
  // Greenland
  [
    [82, -35], [78, -18], [70, -22], [60, -44], [66, -54], [76, -68], [82, -55],
  ],
  // South America
  [
    [11, -74], [10, -62], [5, -52], [0, -49], [-5, -35], [-15, -39],
    [-23, -43], [-34, -53], [-42, -64], [-54, -68], [-53, -73], [-40, -74],
    [-22, -71], [-12, -77], [-4, -81], [4, -77],
  ],
  // Europe
  [
    [36, -9], [43, -9], [48, -5], [51, 2], [54, 9], [58, 6], [64, 10],
    [70, 20], [70, 31], [65, 40], [58, 42], [50, 40], [45, 38], [41, 29],
    [38, 24], [40, 18], [44, 12], [43, 5], [37, -2],
  ],
  // UK & Ireland
  [
    [58, -5], [57, -2], [51, 1], [50, -5], [54, -8],
  ],
  // Africa
  [
    [36, -6], [37, 10], [32, 15], [31, 32], [22, 37], [12, 44], [11, 51],
    [2, 45], [-10, 40], [-25, 33], [-34, 25], [-34, 18], [-22, 14],
    [-6, 12], [4, 9], [5, -4], [10, -15], [16, -17], [28, -13],
  ],
  // Madagascar
  [
    [-12, 49], [-16, 50], [-25, 47], [-25, 44], [-16, 45],
  ],
  // Asia + Middle East + India
  [
    [42, 29], [41, 41], [37, 36], [30, 35], [13, 44], [16, 54], [24, 59],
    [25, 67], [22, 69], [15, 74], [8, 77], [13, 80], [22, 88], [21, 92],
    [16, 97], [7, 100], [1, 104], [10, 105], [16, 108], [21, 108], [24, 118],
    [31, 122], [38, 121], [35, 129], [42, 131], [50, 141], [60, 165],
    [66, 178], [72, 140], [74, 105], [72, 72], [68, 55], [60, 42], [50, 40],
  ],
  // Japan
  [
    [44, 145], [40, 142], [35, 140], [31, 130], [35, 132], [41, 140],
  ],
  // Indonesia / Borneo / Sumatra / Java
  [
    [5, 95], [-6, 105], [-8, 115], [-6, 107], [1, 102],
  ],
  [
    [6, 117], [1, 118], [-3, 116], [-3, 110], [2, 109],
  ],
  [
    [-2, 131], [-7, 141], [-9, 148], [-5, 146], [-1, 136],
  ],
  // Australia
  [
    [-12, 131], [-12, 136], [-16, 141], [-11, 142], [-20, 149], [-28, 153],
    [-37, 150], [-38, 141], [-32, 132], [-34, 115], [-22, 114], [-16, 123],
  ],
  // New Zealand
  [
    [-35, 173], [-38, 178], [-46, 168], [-44, 166], [-40, 173],
  ],
];

interface PolyBounds {
  poly: ReadonlyArray<[number, number]>;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const CONTINENT_BOUNDS: PolyBounds[] = CONTINENTS.map((poly) => {
  let minLat = 90;
  let maxLat = -90;
  let minLng = 180;
  let maxLng = -180;
  for (const [lat, lng] of poly) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return { poly, minLat, maxLat, minLng, maxLng };
});

function isPointInPolygon(lat: number, lng: number, poly: ReadonlyArray<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLandCoord(lat: number, lng: number): boolean {
  for (const b of CONTINENT_BOUNDS) {
    if (lat < b.minLat || lat > b.maxLat || lng < b.minLng || lng > b.maxLng) continue;
    if (isPointInPolygon(lat, lng, b.poly)) return true;
  }
  return false;
}

const HOTSPOT_COORDS: [number, number][] = [
  [28.6, 77.2],   // Delhi
  [19.0, 72.8],   // Mumbai
  [12.9, 77.6],   // Bengaluru
  [1.3, 103.8],   // Singapore
  [35.6, 139.7],  // Tokyo
  [51.5, -0.1],   // London
  [50.1, 8.6],    // Frankfurt
  [40.7, -74.0],  // New York
  [37.7, -122.4], // San Francisco
  [25.2, 55.3],   // Dubai
  [-23.5, -46.6], // Sao Paulo
  [-33.8, 151.2], // Sydney
  [6.5, 3.4],     // Lagos
  [55.7, 37.6],   // Moscow
  [22.3, 114.1],  // Hong Kong
  [43.6, -79.4],  // Toronto
];

export function ThreatGlobe({
  fullSphere = false,
  interactive = false,
  className,
}: ThreatGlobeProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [cursorMode, setCursorMode] = useState<'idle' | 'hover' | 'dragging'>('idle');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dotCount = fullSphere ? 2600 : 540;
    const dots: GlobeDot[] = [];
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < dotCount; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dotCount);
      const x = Math.sin(phi) * Math.cos(theta);
      const y = Math.cos(phi);
      const z = Math.sin(phi) * Math.sin(theta);

      if (fullSphere) {
        const lat = (Math.asin(Math.max(-1, Math.min(1, y))) * 180) / Math.PI;
        const lng = (Math.atan2(x, z) * 180) / Math.PI;
        const isLand = isLandCoord(lat, lng);
        // Keep all land dots + sparse ocean texture dots for clean 3D volume
        if (isLand || i % 4 === 0) {
          dots.push({ x, y, z, isLand });
        }
      } else {
        dots.push({ x, y, z, isLand: true });
      }
    }

    const hotspots: Hotspot[] = HOTSPOT_COORDS.map(([lat, lng], idx) => ({
      ...latLngToVec3(lat, lng),
      pulseOffset: idx * 0.7,
    }));

    const meshEdges: [number, number][] = [];
    for (let i = 0; i < hotspots.length; i++) {
      for (let j = i + 1; j < hotspots.length; j++) {
        const a = hotspots[i];
        const b = hotspots[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        if (dist < 1.15) meshEdges.push([i, j]);
      }
    }

    const arcs: AttackArc[] = [
      { from: 7, to: 0, progress: 0.1, speed: 0.0045 },
      { from: 5, to: 1, progress: 0.45, speed: 0.004 },
      { from: 3, to: 2, progress: 0.72, speed: 0.005 },
      { from: 9, to: 0, progress: 0.28, speed: 0.0044 },
      { from: 13, to: 6, progress: 0.6, speed: 0.0038 },
      { from: 14, to: 4, progress: 0.85, speed: 0.0048 },
      { from: 8, to: 7, progress: 0.15, speed: 0.0042 },
      { from: 12, to: 5, progress: 0.5, speed: 0.004 },
    ];

    let width = 0;
    let height = 0;
    let rotationY = -1.35; // Frames India, Asia, Europe & Africa front-and-center
    let tiltX = 0.28;
    let targetTiltX = 0.28;
    let velY = 0;
    let velX = 0;
    let isDragging = false;
    let isHoveringSphere = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let activePointerId: number | null = null;
    let isVisible = true;
    let frameId = 0;
    let time = 0;

    const getSphereGeom = () => {
      const radius = fullSphere
        ? Math.min(width, height) * 0.42
        : Math.min(width * 0.45, height * 0.9, 420);
      const cx = width / 2;
      const cy = fullSphere ? height / 2 : height * 0.96;
      return { radius, cx, cy };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const updateBadgePosition = (clientX: number, clientY: number) => {
      if (!badgeRef.current) return;
      badgeRef.current.style.transform = `translate3d(${(clientX + 16).toFixed(1)}px, ${(clientY - 18).toFixed(1)}px, 0)`;
    };

    const isInsideSphere = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const { radius, cx, cy } = getSphereGeom();
      const dx = clientX - rect.left - cx;
      const dy = clientY - rect.top - cy;
      return Math.hypot(dx, dy) <= radius * 1.05;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (interactive || reducedMotion) return;
      const normY = e.clientY / window.innerHeight - 0.5;
      targetTiltX = 0.24 + normY * 0.14;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      if (e.pointerType !== 'touch') {
        updateBadgePosition(e.clientX, e.clientY);
      }

      if (isDragging && activePointerId === e.pointerId) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        const sens = 0.0068;
        rotationY += dx * sens;
        tiltX = Math.max(-0.85, Math.min(0.85, tiltX + dy * sens));
        velY = dx * sens;
        velX = dy * sens;
        return;
      }

      if (e.pointerType !== 'touch') {
        const inside = isInsideSphere(e.clientX, e.clientY);
        if (inside !== isHoveringSphere) {
          isHoveringSphere = inside;
          setCursorMode(inside ? 'hover' : 'idle');
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      if (!isInsideSphere(e.clientX, e.clientY)) return;
      isDragging = true;
      activePointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      velY = 0;
      velX = 0;
      if (e.pointerType !== 'touch') {
        updateBadgePosition(e.clientX, e.clientY);
      }
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
      setCursorMode('dragging');
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!interactive || !isDragging) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      isDragging = false;
      activePointerId = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      if (e.pointerType !== 'touch') {
        const inside = isInsideSphere(e.clientX, e.clientY);
        isHoveringSphere = inside;
        setCursorMode(inside ? 'hover' : 'idle');
      } else {
        isHoveringSphere = false;
        setCursorMode('idle');
      }
    };

    const handlePointerLeave = () => {
      if (!interactive || isDragging) return;
      isHoveringSphere = false;
      setCursorMode('idle');
    };

    if (!interactive) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    } else {
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerUp);
      canvas.addEventListener('pointerleave', handlePointerLeave);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const rotatePoint = (p: Vec3, rotY: number, rotX: number): Vec3 => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = p.x * cosY + p.z * sinY;
      const z1 = -p.x * sinY + p.z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      return { x: x1, y: y2, z: z2 };
    };

    const drawGraticule = (cx: number, cy: number, radius: number) => {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 0.75;

      // Subtle latitude parallels (-30, 0, +30)
      for (const latDeg of [-30, 0, 30]) {
        const lat = (latDeg * Math.PI) / 180;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 64; step++) {
          const lng = (step / 64) * Math.PI * 2;
          const pt = rotatePoint(
            {
              x: Math.cos(lat) * Math.sin(lng),
              y: Math.sin(lat),
              z: Math.cos(lat) * Math.cos(lng),
            },
            rotationY,
            tiltX,
          );
          if (pt.z < 0) {
            started = false;
            continue;
          }
          const sx = cx + pt.x * radius;
          const sy = cy - pt.y * radius;
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
        ctx.stroke();
      }

      // Subtle longitude meridians every 60°
      for (let m = 0; m < 6; m++) {
        const lng = (m * Math.PI) / 3;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 48; step++) {
          const lat = -Math.PI / 2 + (step / 48) * Math.PI;
          const pt = rotatePoint(
            {
              x: Math.cos(lat) * Math.sin(lng),
              y: Math.sin(lat),
              z: Math.cos(lat) * Math.cos(lng),
            },
            rotationY,
            tiltX,
          );
          if (pt.z < 0) {
            started = false;
            continue;
          }
          const sx = cx + pt.x * radius;
          const sy = cy - pt.y * radius;
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
        ctx.stroke();
      }
    };

    const draw = () => {
      frameId = window.requestAnimationFrame(draw);
      if (!isVisible || width === 0 || height === 0) return;

      if (!isDragging) {
        if (Math.abs(velY) > 0.00015 || Math.abs(velX) > 0.00015) {
          rotationY += velY;
          tiltX = Math.max(-0.85, Math.min(0.85, tiltX + velX));
          velY *= 0.94;
          velX *= 0.92;
        } else if (!reducedMotion) {
          rotationY += fullSphere ? 0.0022 : 0.002;
        }
        if (!interactive && !reducedMotion) {
          tiltX += (targetTiltX - tiltX) * 0.05;
        }
      }

      if (!reducedMotion) {
        time += 0.025;
      }

      ctx.clearRect(0, 0, width, height);

      const { radius, cx, cy } = getSphereGeom();

      // 3D sphere body with directional key light & dark shadow limb (no green glow)
      const bodyGrad = fullSphere
        ? ctx.createRadialGradient(
            cx - radius * 0.3,
            cy - radius * 0.32,
            radius * 0.06,
            cx,
            cy,
            radius,
          )
        : ctx.createRadialGradient(
            cx,
            cy - radius * 0.35,
            radius * 0.05,
            cx,
            cy,
            radius,
          );
      if (fullSphere) {
        bodyGrad.addColorStop(0, 'rgba(24, 29, 36, 0.95)');
        bodyGrad.addColorStop(0.62, 'rgba(13, 17, 23, 0.97)');
        bodyGrad.addColorStop(1, 'rgba(7, 10, 14, 0.99)');
      } else {
        bodyGrad.addColorStop(0, 'rgba(26, 31, 42, 0.72)');
        bodyGrad.addColorStop(0.72, 'rgba(13, 16, 23, 0.85)');
        bodyGrad.addColorStop(1, 'rgba(224, 90, 84, 0.12)');
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle latitude/longitude graticule inside full sphere
      if (fullSphere) {
        drawGraticule(cx, cy, radius);
      }

      // Crisp neutral sphere hairline rim
      ctx.strokeStyle = fullSphere
        ? 'rgba(255, 255, 255, 0.12)'
        : 'rgba(224, 90, 84, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (fullSphere) {
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, radius, Math.PI * 1.03, Math.PI * 1.97);
      }
      ctx.stroke();

      // Continents & surface halftone dots
      for (const dot of dots) {
        const r = rotatePoint(dot, rotationY, tiltX);
        if (fullSphere) {
          if (!dot.isLand && r.z < 0.05) continue;
          if (dot.isLand && r.z < -0.25) continue;
        } else if (r.z < -0.15) {
          continue;
        }

        const sx = cx + r.x * radius;
        const sy = cy - r.y * radius;
        if (!fullSphere && sy > height + 10) continue;

        if (fullSphere) {
          if (dot.isLand) {
            if (r.z < 0) {
              // Subtle far-side continent silhouette
              ctx.fillStyle = 'rgba(203, 213, 225, 0.06)';
              ctx.beginPath();
              ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // 3D directional lighting from upper-left
              const light = Math.max(0, Math.min(1, r.z * 0.78 - r.x * 0.25 + r.y * 0.25));
              const size = 1.05 + r.z * 1.05;
              const alpha = 0.22 + light * 0.6;
              ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
              ctx.beginPath();
              ctx.arc(sx, sy, size, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // Very faint ocean micro-dots for subtle sphere texture
            const alpha = 0.04 + r.z * 0.06;
            ctx.fillStyle = `rgba(155, 163, 175, ${alpha})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const depth = (r.z + 0.15) / 1.15;
          const size = 0.75 + depth * 1.15;
          const alpha = 0.08 + depth * 0.34;
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const projected = hotspots.map((h) => {
        const r = rotatePoint(h, rotationY, tiltX);
        return {
          r,
          sx: cx + r.x * radius,
          sy: cy - r.y * radius,
          pulseOffset: h.pulseOffset,
        };
      });

      // Hairline crimson threat network mesh
      ctx.lineWidth = 0.7;
      for (const [i, j] of meshEdges) {
        const a = projected[i];
        const b = projected[j];
        if (a.r.z < 0 && b.r.z < 0) continue;
        const visibility = Math.max(0, Math.min(1, (a.r.z + b.r.z + 0.3) * 0.5));
        ctx.strokeStyle = `rgba(240, 117, 112, ${0.06 + visibility * 0.16})`;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Animated crimson attack arcs across the globe
      for (const arc of arcs) {
        if (!reducedMotion) {
          arc.progress += arc.speed;
          if (arc.progress > 1) arc.progress = 0;
        }
        const start = hotspots[arc.from];
        const end = hotspots[arc.to];
        const rStart = rotatePoint(start, rotationY, tiltX);
        const rEnd = rotatePoint(end, rotationY, tiltX);
        if (rStart.z < -0.1 && rEnd.z < -0.1) continue;

        const segments = 24;
        const trailLen = 0.3;
        const head = arc.progress;
        const tail = Math.max(0, head - trailLen);

        ctx.beginPath();
        let started = false;
        let headX = 0;
        let headY = 0;
        let headVisible = false;

        for (let s = 0; s <= segments; s++) {
          const t = tail + ((head - tail) * s) / segments;
          const lx = start.x + (end.x - start.x) * t;
          const ly = start.y + (end.y - start.y) * t;
          const lz = start.z + (end.z - start.z) * t;
          const len = Math.hypot(lx, ly, lz) || 1;
          const lift = 1 + Math.sin(t * Math.PI) * 0.18;
          const pt = rotatePoint(
            { x: (lx / len) * lift, y: (ly / len) * lift, z: (lz / len) * lift },
            rotationY,
            tiltX,
          );
          if (pt.z < -0.15) continue;
          const sx = cx + pt.x * radius;
          const sy = cy - pt.y * radius;
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          if (s === segments) {
            headX = sx;
            headY = sy;
            headVisible = pt.z > 0;
          }
        }

        if (started) {
          ctx.strokeStyle = 'rgba(240, 117, 112, 0.72)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        if (headVisible && (fullSphere || headY < height)) {
          ctx.fillStyle = '#f07570';
          ctx.beginPath();
          ctx.arc(headX, headY, 2.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(240, 117, 112, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(headX, headY, 5.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Hotspot nodes
      for (const node of projected) {
        if (node.r.z < 0.04 || (!fullSphere && node.sy > height)) continue;
        const pulse = 0.5 + 0.5 * Math.sin(time * 2 + node.pulseOffset);
        ctx.fillStyle = 'rgba(240, 117, 112, 0.9)';
        ctx.beginPath();
        ctx.arc(node.sx, node.sy, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(240, 117, 112, ${0.2 + pulse * 0.28})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(node.sx, node.sy, 3.6 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    frameId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      if (!interactive) {
        window.removeEventListener('mousemove', handleMouseMove);
      } else {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerUp);
        canvas.removeEventListener('pointerleave', handlePointerLeave);
      }
      observer.disconnect();
    };
  }, [fullSphere, interactive]);

  const cursorClass = interactive
    ? cursorMode === 'dragging'
      ? 'cursor-grabbing touch-none select-none'
      : cursorMode === 'hover'
        ? 'cursor-grab touch-none select-none'
        : 'touch-none select-none'
    : 'pointer-events-none';

  const showBadge = interactive && mounted && cursorMode !== 'idle';

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-label={
          interactive
            ? 'Interactive rotating 3D Earth threat globe — drag to turn'
            : 'Animated rotating global phishing threat network'
        }
        className={`h-full w-full ${cursorClass} ${className ?? ''}`.trim()}
      />
      {interactive && mounted
        ? createPortal(
            <div
              ref={badgeRef}
              aria-hidden="true"
              className="pointer-events-none fixed left-0 top-0 z-[70] transition-opacity duration-150"
              style={{
                opacity: showBadge ? 1 : 0,
                willChange: 'transform, opacity',
              }}
            >
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.04em] shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-md transition-transform duration-150 ${
                  cursorMode === 'dragging'
                    ? 'scale-95 border-[#6fd396]/60 bg-[#0d1117]/95 text-[#6fd396]'
                    : 'scale-100 border-[#6fd396]/35 bg-[#0d1117]/90 text-[#f3f5f7]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#6fd396] shadow-[0_0_8px_#6fd396]" />
                <span>{cursorMode === 'dragging' ? 'Turning globe' : 'Drag to turn'}</span>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
