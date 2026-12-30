import Link from 'fumadocs-core/link';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';
import type { CSSProperties } from 'react';
import { Circulation } from './circulation';
import { type Graphic, Hero, type Layout, type Product, Stage, Text } from './home-graphics';

interface Content {
  name: string;
  title: string;
  description: string;
  install?: string;
  product: Product;
  sections: {
    title: string;
    description: string;
    graphic: Graphic;
    link?: { title: string; href: string };
  }[];
  links: { title: string; description: string; href: string }[];
}

export const content: Content = {
  name: 'hemo',
  title: 'Give localhost a public URL, on your own server.',
  description:
    'An ngrok alternative that you host yourself. One 1 MB program is both the relay and the client, and nobody has to sign up.',
  install: 'curl -fsSL https://raw.githubusercontent.com/KartikLabhshetwar/hemo/main/install.sh | sh',
  product: {
    kind: 'code',
    title: 'Your machine',
    lang: 'bash',
    code: 'hemo http 3000 --server relay.example.com --subdomain demo',
    output: {
      title: 'Output',
      lang: 'text',
      code: `inspect at http://localhost:4040
https://demo.tunnel.example.com -> localhost:3000
GET / 200 8ms
GET /docs/quickstart 200 1ms`,
    },
    mark: 'https://demo',
  },
  sections: [
    {
      title: 'Your traffic crosses one server, and it is yours.',
      description:
        'Run `hemo server` on any small VPS. Requests come in there and travel to your laptop over a connection your laptop opened, so your router and firewall stay as they are.',
      graphic: { kind: 'demo', demo: <div className="p-5 sm:p-10"><Circulation /></div> },
      link: { title: 'Host a relay', href: '/docs/self-host' },
    },
    {
      title: 'See every request, then send it again.',
      description:
        'A webhook failed? Open `localhost:4040`, read both sides, fix your handler and press Replay. The last 100 requests stay on your machine, in memory.',
      graphic: {
        kind: 'image',
        src: '/inspector-light.png',
        dark: '/inspector-dark.png',
        alt: 'The hemo inspector. A list of requests on the left, and a failed payment webhook with its headers and bodies on the right.',
        width: 1520,
        height: 1000,
      },
      link: { title: 'Inspect and replay', href: '/docs/http#inspect-and-replay-requests' },
    },
    {
      title: 'Small enough to forget it is running.',
      description:
        'Relay and client together use 3.2 MB of memory with 64 connections open. bore answers small requests faster, and the benchmarks show where each tool wins.',
      graphic: {
        kind: 'chart',
        caption: 'Memory of relay and client together, Linux x64, 64 connections. Less is better.',
        bars: [
          { label: 'hemo', value: 3.2, display: '3.2 MB' },
          { label: 'bore', value: 4.2, display: '4.2 MB' },
          { label: 'chisel', value: 47.3, display: '47.3 MB' },
          { label: 'frp', value: 55.5, display: '55.5 MB' },
        ],
      },
      link: { title: 'Read the benchmarks', href: '/docs/benchmarks' },
    },
    {
      title: 'One file for every machine your team has.',
      description:
        'No runtime, no package manager and no account. The same file is the client on a laptop and the relay on a server.',
      graphic: {
        kind: 'parts',
        parts: [
          { title: 'macOS', description: 'Apple Silicon' },
          { title: 'macOS', description: 'Intel, not tested yet' },
          { title: 'Windows', description: 'x64' },
          { title: 'Linux', description: 'x64, any distribution' },
          { title: 'Linux', description: 'arm64, any distribution' },
          { title: 'From source', description: '`blood build`' },
        ],
      },
      link: { title: 'Install hemo', href: '/docs/install' },
    },
  ],
  links: [
    {
      title: 'Quickstart',
      description: 'Run a relay and a tunnel on one machine in two minutes.',
      href: '/docs/quickstart',
    },
    {
      title: 'Share from your computer',
      description: 'Get a public link with one command. No server, no domain.',
      href: '/docs/share',
    },
    {
      title: 'Set up with an AI agent',
      description: 'Copy one prompt into Claude Code, Codex or Cursor.',
      href: '/docs/agents',
    },
    {
      title: 'Host a relay',
      description: 'Put it on a server, with or without your own domain.',
      href: '/docs/self-host',
    },
    {
      title: 'Security',
      description: 'The link to the relay is authenticated but not encrypted. Know what that means.',
      href: '/docs/security',
    },
  ],
};

const { name, title, description, install, product, links, sections } = content;
let layout: Layout = 'split';
if (product.kind === 'code') layout = 'poster';
else if (product.kind === 'image' && product.width >= 1600 && product.width > product.height)
  layout = 'wide';

const voice = `text-balance wrap-break-word ${
  layout === 'poster'
    ? 'leading-[1.08] font-bold tracking-tight'
    : 'font-display leading-[1.05] font-semibold tracking-[-0.012em]'
}`;
const sizes = {
  split: 'text-4xl sm:text-5xl',
  wide: 'text-4xl sm:text-6xl',
  poster: 'text-4xl',
};
const body = 'max-w-xl text-[1.0625rem] leading-normal text-pretty';
const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current';

export function HomePage() {
  const actions = (
    <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
      <Link
        href={links[0]?.href ?? '/docs'}
        className={`flex h-8 items-center rounded-xs bg-fd-primary px-3 text-sm text-fd-primary-foreground hover:bg-fd-primary/85 ${focus}`}
      >
        Get started
      </Link>
      {install && (
        <CodeBlock
          className="my-0 max-w-full min-w-0 rounded-xs border-0 bg-current/10 [--color-fd-muted-foreground:currentColor] *:first:top-1 *:first:right-1"
          viewportProps={{
            className: 'me-7 flex h-8 items-center py-0',
            style: { '--padding-right': '0.5rem' } as CSSProperties,
          }}
        >
          <Pre>
            <code>
              <span className="line">{install}</span>
            </code>
          </Pre>
        </CodeBlock>
      )}
    </div>
  );

  return (
    <div className="@container flex flex-1 flex-col gap-24 overflow-x-clip pb-24 [--gutter:max(1rem,calc(50cqw-var(--fd-layout-width,1400px)/2+1rem))] lg:gap-32 lg:pb-32">
      <Hero layout={layout} name={name} product={product}>
        <h1 className={`${voice} ${sizes[layout]}`}>{title}</h1>
        <div className="grid gap-7">
          <p className={body}>{description}</p>
          {actions}
        </div>
      </Hero>

      {sections.map((section, i) => (
        <section
          key={section.title}
          className={`grid items-start gap-x-16 gap-y-10 px-(--gutter) *:min-w-0 ${i % 2 ? 'lg:grid-cols-[5fr_7fr]' : 'lg:grid-cols-[7fr_5fr] lg:*:first:order-1'}`}
        >
          <div className="grid gap-6 lg:sticky lg:top-24">
            <h2 className={`${voice} text-4xl`}>
              <Text>{section.title}</Text>
            </h2>
            <p className={body}>
              <Text>{section.description}</Text>
            </p>
            {section.link && (
              <Link
                href={section.link.href}
                className={`w-fit text-sm font-medium underline decoration-fd-primary decoration-2 underline-offset-6 hover:text-fd-primary ${focus}`}
              >
                <Text>{section.link.title}</Text>
              </Link>
            )}
          </div>
          <Stage graphic={section.graphic} index={i} />
        </section>
      ))}

      <section className="grid items-start gap-x-16 gap-y-10 px-(--gutter) *:min-w-0 lg:grid-cols-[5fr_7fr]">
        <div className="grid gap-7 border-t-[1.5px] border-current pt-8 lg:pt-10">
          <h2 className={`${voice} text-4xl`}>Start using {name}</h2>
          {actions}
        </div>
        <nav aria-label="Documentation" className="divide-y border-t-[1.5px] border-t-current">
          {links.map((link) => (
            <Link
              key={link.title}
              href={link.href}
              className={`group grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[2fr_3fr] ${focus}`}
            >
              <span className="font-medium underline-offset-4 group-hover:underline">
                <Text>{link.title}</Text>
              </span>
              <span className="text-pretty text-fd-muted-foreground">
                <Text>{link.description}</Text>
              </span>
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
