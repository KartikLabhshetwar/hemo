import type { Metadata } from 'next';
import { Martian_Mono, Schibsted_Grotesk } from 'next/font/google';
import { appName } from '@/lib/shared';
import { Provider } from '@/components/provider';
import './global.css';

const sans = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-schibsted' });
const mono = Martian_Mono({ subsets: ['latin'], variable: '--font-martian' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: `${appName}: a public URL for localhost`, template: `%s | ${appName}` },
  description: 'A small ngrok alternative that you host yourself. One 1 MB program is both the relay and the client.',
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
