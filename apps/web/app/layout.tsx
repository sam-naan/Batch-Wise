import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';
import { PointerFx } from '@/components/pointer-fx';
import { Splash } from '@/components/splash';
import { ToastProvider } from '@/components/ui/toast';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-bricolage' });
const body = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-atkinson' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-jetbrains' });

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

// Plays the logo intro on every full page load (opening or refreshing the app), unless the visitor prefers
// reduced motion. It waits in its first frame ('wait') until <Splash /> has hydrated, so a slow load can't eat
// into it, then plays in full ('play'). The flag is cleared after it has finished so in-app navigation
// animates without the intro delay.
const splashScript = `try{var d=document.documentElement;if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.dataset.splash='wait';setTimeout(function(){if(d.dataset.splash==='wait')d.dataset.splash='play'},4000);addEventListener('animationend',function(e){if(e.animationName==='splash-out')setTimeout(function(){delete d.dataset.splash},1200)});setTimeout(function(){delete d.dataset.splash},12000)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + splashScript }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <Splash />
        <PointerFx />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
