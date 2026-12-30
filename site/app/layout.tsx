import type { Metadata } from 'next';
import { appName, siteUrl } from '@/lib/shared';
import { Provider } from '@/components/provider';
import './global.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${appName}: a public URL for localhost`, template: `%s | ${appName}` },
  description: 'A small ngrok alternative that you host yourself. One 1 MB program is both the relay and the client.',
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
