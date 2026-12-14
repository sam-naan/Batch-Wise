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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f6fa' },
    { media: '(prefers-color-scheme: dark)', color: '#12152a' },
  ],
};

// Applies the saved theme before first paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem('bw-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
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
