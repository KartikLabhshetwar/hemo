import Link from 'next/link';
import { Circulation } from '@/components/circulation';

const PARTS = [
  {
    title: 'Web services',
    command: 'hemo http 3000',
    text: 'Uploads, streaming responses, server-sent events and WebSockets all pass through.',
    href: '/docs/http',
  },
  {
    title: 'Anything on TCP',
    command: 'hemo tcp 22',
    text: 'SSH, a database or a game server, each on its own public port.',
    href: '/docs/tcp',
  },
  {
    title: 'Look inside, send again',
    command: 'localhost:4040',
    text: 'See the last 100 requests and replay a webhook without triggering it again.',
    href: '/docs/http#inspect-and-replay-requests',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16 md:py-24">
      <h1 className="max-w-3xl font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance md:text-7xl">
        A public URL for localhost
      </h1>
      <p className="mt-6 max-w-xl text-lg text-fd-muted-foreground">
        hemo is a small ngrok alternative that you host yourself. One 1 MB program is both the relay and the client. There is no account.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/docs/quickstart" className="rounded-full bg-fd-primary px-5 py-2.5 font-medium text-fd-primary-foreground hover:opacity-90">
          Try it in two minutes
        </Link>
        <Link href="/docs/self-host" className="rounded-full border bg-fd-card px-5 py-2.5 font-medium hover:bg-fd-accent">
          Host a relay
        </Link>
      </div>

      <div className="my-16 md:my-20">
        <Circulation />
      </div>

      <div className="grid gap-px overflow-hidden rounded-2xl border bg-fd-border md:grid-cols-3">
        {PARTS.map((part) => (
          <Link key={part.title} href={part.href} className="bg-fd-card p-6 hover:bg-fd-accent">
            <h2 className="text-lg font-semibold">{part.title}</h2>
            <code className="mt-2 block font-mono text-xs text-fd-primary">{part.command}</code>
            <p className="mt-3 text-sm text-fd-muted-foreground">{part.text}</p>
          </Link>
        ))}
      </div>

      <p className="mt-12 max-w-2xl text-fd-muted-foreground">
        hemo is young and so is{' '}
        <a href="https://blood-lang.org" className="font-medium text-fd-foreground underline underline-offset-4">
          Blood
        </a>
        , the language it is written in. The link between the client and the relay is authenticated but not encrypted. Read{' '}
        <Link href="/docs/security" className="font-medium text-fd-foreground underline underline-offset-4">
          what that means
        </Link>{' '}
        before you expose anything sensitive.
      </p>
    </main>
  );
}
