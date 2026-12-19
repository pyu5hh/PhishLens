'use client';

import { IndianRupee, Link2, MessageCircleWarning, ShieldCheck, Smartphone } from 'lucide-react';
import type { SyncedPointer } from '@/hooks/use-synced-pointer';

interface HeroPopupsProps {
  pointer: SyncedPointer;
  protectedMode: boolean;
}

interface FloatingCard {
  id: string;
  channel: string;
  message: string;
  alertTag: string;
  safeTag: string;
  icon: typeof MessageCircleWarning;
  positionClass: string;
  depthX: number;
  depthY: number;
  baseRotate: number;
}

const CARDS: FloatingCard[] = [
  {
    id: 'whatsapp-kyc',
    channel: 'WhatsApp · 2m ago',
    message: 'SBI YONO KYC expires in 2 hrs. Tap to update now',
    alertTag: 'Urgency trap',
    safeTag: 'Blocked',
    icon: MessageCircleWarning,
    positionClass: 'left-2 top-64 xl:left-4',
    depthX: 16,
    depthY: 12,
    baseRotate: -1.6,
  },
  {
    id: 'upi-qr',
    channel: 'UPI QR · Payload',
    message: '₹4,999 pre-filled collect request hidden in QR',
    alertTag: 'Amount alert',
    safeTag: 'Shielded',
    icon: IndianRupee,
    positionClass: 'left-4 top-[424px] xl:left-8',
    depthX: 14,
    depthY: 10,
    baseRotate: 1.2,
  },
  {
    id: 'url-spoof',
    channel: 'URL X-Ray · Spoof',
    message: 'Subdomain says paypal — true host is verify[.]xyz',
    alertTag: 'Impersonation',
    safeTag: 'Intercepted',
    icon: Link2,
    positionClass: 'right-2 top-[264px] xl:right-4',
    depthX: 16,
    depthY: 12,
    baseRotate: 1.5,
  },
  {
    id: 'apk-scam',
    channel: 'SMS · Attachment',
    message: 'HDFC_Rewards_Update.apk detected in message',
    alertTag: 'Malware risk',
    safeTag: 'Quarantined',
    icon: Smartphone,
    positionClass: 'right-4 top-[436px] xl:right-8',
    depthX: 14,
    depthY: 10,
    baseRotate: -1.4,
  },
];

export function HeroPopups({ pointer, protectedMode }: HeroPopupsProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-visible lg:block"
    >
      {CARDS.map((card) => {
        const Icon = protectedMode ? ShieldCheck : card.icon;
        const tx = pointer.x * card.depthX;
        const ty = pointer.y * card.depthY;
        const rot = card.baseRotate + pointer.x * 1.1;

        return (
          <div
            key={card.id}
            style={{
              transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`,
            }}
            className={`absolute w-60 rounded-xl border bg-[#161b22]/95 p-4 text-left backdrop-blur-sm transition-colors duration-300 will-change-transform ${card.positionClass} ${
              protectedMode
                ? 'border-[#224732]'
                : 'border-[#30363d]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-[#9ba3af]">
                <Icon
                  strokeWidth={1.6}
                  className={`h-3.5 w-3.5 shrink-0 transition-colors duration-300 ${
                    protectedMode ? 'text-[#6fd396]' : 'text-[#f07570]'
                  }`}
                />
                {card.channel}
              </span>
              <span
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors duration-300 ${
                  protectedMode
                    ? 'border-[#224732] bg-[#102419] text-[#6fd396]'
                    : 'border-[#4f2224] bg-[#261213] text-[#f07570]'
                }`}
              >
                {protectedMode ? card.safeTag : card.alertTag}
              </span>
            </div>
            <p className="mt-2 font-mono text-[11px] leading-4 text-[#d8dee6] tabular-nums">
              {card.message}
            </p>
          </div>
        );
      })}
    </div>
  );
}
