import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { PointerFx } from '@/components/pointer-fx';
import { ToastProvider } from '@/components/ui/toast';
import './globals.css';

// Self-hosted (SIL Open Font License), latin subset: no font request at build time, and none to wait for at runtime.
const display = localFont({
  src: './fonts/Bricolage-Variable.woff2',
  weight: '600 800',
  display: 'swap',
  variable: '--font-bricolage',
});
const body = localFont({
  src: [
    { path: './fonts/Atkinson-400.woff2', weight: '400' },
    { path: './fonts/Atkinson-700.woff2', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-atkinson',
});
const mono = localFont({
  src: './fonts/JetBrainsMono-500.woff2',
  weight: '500',
  display: 'swap',
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: { default: 'Batch Wise', template: '%s · Batch Wise' },
  description: 'Ask the batches above you. Seniors answer, helpful answers earn points, and every answer stays for the next batch.',
  applicationName: 'Batch Wise',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#161c4f',
};


// Decides, before first paint, whether the start-of-app logo animation plays: once per browser session, and only
// for someone who is signed in (signed-out visitors get the landing page's own intro).
const introScript = `try{var d=document.documentElement;if(!sessionStorage.getItem('bw-intro')&&/(^|; )sb-[^=]*-auth-token/.test(document.cookie)){d.dataset.intro='1';sessionStorage.setItem('bw-intro','1')}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <PointerFx />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
