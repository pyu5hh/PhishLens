import './globals.css';
import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope, Space_Grotesk } from 'next/font/google';
import { Navbar } from '@/components/navbar';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heading',
});
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });
const favicon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 4 56 13v20c0 15-10 23-24 27C18 56 8 48 8 33V13L32 4Z" fill="#111815" stroke="#79b184" stroke-width="2"/><path d="M15 32Q32 18 49 32Q32 46 15 32Z" fill="none" stroke="#79b184" stroke-width="2"/><circle cx="32" cy="32" r="6" fill="#79b184"/><circle cx="30" cy="30" r="1.5" fill="#f5f6f3"/></svg>`)}`;

export const metadata: Metadata = {
  title: 'PhishLens — Safe by default, verified before you click',
  description: 'Inspect suspicious links, QR codes, UPI IDs, and WhatsApp messages before you click or pay.',
  icons: { icon: favicon },
  openGraph: {
    title: 'PhishLens — Safe by default, verified before you click',
    description: 'Inspect suspicious links, QR codes, UPI IDs, and WhatsApp messages before you click or pay.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PhishLens — Safe by default, verified before you click',
    description: 'Inspect suspicious links, QR codes, UPI IDs, and WhatsApp messages before you click or pay.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${manrope.variable} ${spaceGrotesk.variable} ${mono.variable} font-sans antialiased`}
      >
        <Navbar />
        {children}
      </body>
    </html>
  );
}
