import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';

interface Snippet {
  title: string;
  lang: string;
  code: string;
}
export type Product =
  | { kind: 'demo'; demo: ReactNode }
  | {
      kind: 'image';
      src: string;
      dark?: string;
      alt: string;
      width: number;
      height: number;
    }
  | ({
      kind: 'code';
      output?: Snippet;
      mark?: string;
    } & Snippet);
export type Graphic =
  | Product
  | { kind: 'chart'; caption: string; bars: { label: string; value: number; display: string }[] }
  | { kind: 'parts'; parts: { title: string; description?: string }[] };

const beam = '-inset-y-[30%] -left-[6%] right-[2%] rotate-9 skew-x-[-26deg]';
const lights = [
  `${beam} bg-[repeating-linear-gradient(90deg,white_0_31%,transparent_31%_34.5%)] mask-[repeating-linear-gradient(black_0_29.6%,transparent_30.1%_32%,black_32.5%)]`,
  `${beam} bg-[repeating-linear-gradient(white_0_2.5rem,transparent_2.6rem_4rem)] mask-r-from-72% mask-r-to-73%`,
  `${beam} bg-[linear-gradient(90deg,transparent_18%,white_18.5%_82%,transparent_82.5%)]`,
];
function Wall({
  brand = false,
  light = 0,
  className,
  children,
  ...props
}: ComponentProps<'div'> & { brand?: boolean; light?: number }) {
  return (
    <div
      className={`relative isolate overflow-hidden bg-shade ${brand ? 'bg-wall-brand' : 'bg-wall'} ${className}`}
      {...props}
    >
      <div
        aria-hidden
        className={`pointer-events-none absolute blur-[3px] ${brand ? 'opacity-50 mix-blend-soft-light' : 'opacity-62 mix-blend-overlay dark:opacity-50'} ${lights[light % lights.length]}`}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-grain opacity-45 mix-blend-overlay"
      />
      {children}
    </div>
  );
}
export function Stage({ graphic, index }: { graphic: Graphic; index: number }) {
  const posed = graphic.kind !== 'image' && graphic.kind !== 'demo';
  return (
    <Wall
      light={index + 1}
      className="group @container grid content-center max-sm:-mx-(--gutter) sm:rounded-3xl lg:min-h-112"
    >
      <div
        className={`relative min-w-0 px-[max(1rem,7cqi)] py-[max(2.5rem,8cqi)] ${
          posed
            ? `transition-transform duration-500 ease-out group-focus-within:transform-none group-hover:transform-none motion-reduce:transition-none ${
                index % 2
                  ? '@xl:transform-[perspective(90rem)_rotateX(20deg)_rotateZ(4deg)]'
                  : '@xl:transform-[perspective(90rem)_rotateX(20deg)_rotateZ(-4deg)]'
              }`
            : ''
        }`}
      >
        <Draw {...graphic} />
      </div>
    </Wall>
  );
}

function Draw(graphic: Graphic) {
  switch (graphic.kind) {
    case 'demo':
      return (
        <div className="mx-auto w-3xl max-w-full overflow-hidden rounded-xl bg-fd-background shadow-slab">
          {graphic.demo}
        </div>
      );
    case 'image':
      return <Screen {...graphic} />;
    case 'code':
      return <Code {...graphic} />;
    case 'chart':
      return <Chart {...graphic} />;
    case 'parts':
      return <Parts {...graphic} />;
  }
}
export type Layout = 'split' | 'wide' | 'poster';
export function Hero({
  layout,
  name,
  product,
  children,
}: {
  layout: Layout;
  name: string;
  product: Product;
  children: ReactNode;
}) {
  if (layout === 'wide')
    return (
      <section className="relative isolate grid gap-y-7 px-(--gutter) pt-12 [--brand:var(--color-fd-primary)] [--ink:var(--color-fd-primary-foreground)] *:min-w-0 lg:pt-20">
        <Wall
          brand
          light={2}
          className="absolute! inset-x-0 top-0 bottom-[min(18%,10rem)] -z-10 bg-none! *:first:mask-t-from-30% *:first:mask-t-to-70%"
        />
        <div className="contents text-(--ink) not-dark:[--color-fd-primary-foreground:var(--brand)] not-dark:[--color-fd-primary:var(--ink)] dark:text-fd-foreground">
          {children}
        </div>
        <div className="mt-5 lg:mt-9">
          <Draw {...product} />
        </div>
      </section>
    );
  const other = /[^\x20-\x7e]/.test(name);
  let letter = 0.66;
  if (other) letter = 1;
  else if (name === name.toUpperCase()) letter = 0.8;
  const lettering = (
    <div aria-hidden className="@container col-span-full">
      <div
        style={{ '--width': [...name].length * letter } as CSSProperties}
        className={`text-[length:min(calc(100cqi/var(--width)),34svh,18rem)] -ms-[0.02em] leading-[0.7] font-extrabold tracking-[-0.03em] whitespace-nowrap ${other ? 'pt-[0.16em]' : ''} ${layout === 'split' ? '-mb-[0.1em] text-wall-ink' : 'text-fd-primary'} ${layout === 'poster' && (other || /[gjpqy]/.test(name)) ? 'pb-[0.22em]' : ''}`}
      >
        {name}
      </div>
    </div>
  );
  if (layout === 'poster')
    return (
      <section className="relative isolate grid gap-x-16 gap-y-10 px-(--gutter) pt-10 *:min-w-0 lg:grid-cols-[26rem_1fr]">
        <Wall light={1} className="absolute! inset-0 -z-10 mask-b-from-40% opacity-40" />
        {lettering}
        <div className="grid content-start gap-7">{children}</div>
        <Draw {...product} />
      </section>
    );
  return (
    <section className="grid lg:min-h-[max(32rem,min(calc(100svh-3.5rem),60rem))] lg:grid-cols-[calc(var(--gutter)+25rem)_1fr] xl:grid-cols-[calc(var(--gutter)+30rem)_1fr]">
      <div className="grid content-center gap-7 px-(--gutter) py-10 lg:pe-10 xl:pe-14">
        {children}
      </div>
      <Wall
        brand
        className="grid min-w-0 grid-cols-1 content-center px-[clamp(1rem,5cqi,4rem)] py-[clamp(2.5rem,5cqi,4rem)]"
      >
        <div className="relative mx-auto w-fit max-w-full">
          {lettering}
          <div className="relative">
            <Draw {...product} />
          </div>
        </div>
      </Wall>
    </section>
  );
}

function Screen({ src, dark, alt, width, height }: Extract<Product, { kind: 'image' }>) {
  let className = 'h-auto max-w-full';
  if (width < height) className += ' max-h-[min(64svh,32rem)] w-auto';
  else if (width >= 1600) className += ' max-sm:w-240 max-sm:max-w-none';
  return (
    <div className="mx-auto w-fit max-w-full overflow-x-auto rounded-xl shadow-slab">
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={`${className} ${dark ? 'dark:hidden' : ''}`}
      />
      {dark && (
        <img
          src={dark}
          alt={alt}
          width={width}
          height={height}
          className={`${className} not-dark:hidden`}
        />
      )}
    </div>
  );
}

function Code({ output, mark, ...code }: Extract<Product, { kind: 'code' }>) {
  return (
    <div className="grid gap-4 *:min-w-0">
      <Sheet {...code} mark={mark} />
      {output && (
        <div className="@lg:ms-[14%]">
          <Sheet {...output} mark={mark} />
        </div>
      )}
    </div>
  );
}

function Sheet({ title, lang, code, mark }: Snippet & { mark?: string }) {
  const at = mark ? code.indexOf(mark) : -1;
  return (
    <ServerCodeBlock
      lang={lang}
      code={code}
      codeblock={{
        title,
        className: 'my-0 rounded-xl border-0 bg-slab shadow-slab',
        viewportProps: {
          className: `max-h-100 text-xs leading-[1.6] @md:text-sm @3xl:text-[0.9375rem] ${at === -1 ? '' : 'bg-mark'}`,
          style: { '--line': code.slice(0, at).split('\n').length - 1 } as CSSProperties,
        },
      }}
    />
  );
}
function Chart({ caption, bars }: Extract<Graphic, { kind: 'chart' }>) {
  const max = Math.max(...bars.map((bar) => bar.value));
  const digits = Math.max(...bars.map((bar) => bar.display.length));
  return (
    <figure>
      <dl className="grid gap-5">
        {bars.map((bar, i) => (
          <div key={bar.label}>
            <dt className="mb-1.5 font-medium">{bar.label}</dt>
            <dd className="flex items-center gap-4 text-2xl leading-none font-semibold tracking-tight whitespace-nowrap tabular-nums">
              <span
                aria-hidden
                style={{ width: `calc((100% - ${digits}ch - 1rem) * ${bar.value / max})` }}
                className={`h-12 min-w-2 shrink-0 rounded-[3px] shadow-slab ${i === 0 ? 'bg-fd-primary' : 'bg-slab'}`}
              />
              {bar.display}
            </dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-7 text-sm">{caption}</figcaption>
    </figure>
  );
}
function Parts({ parts }: Extract<Graphic, { kind: 'parts' }>) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 rounded-3xl bg-slab p-3 shadow-slab @2xl:auto-rows-[minmax(5.5rem,auto)] @2xl:grid-cols-3 @2xl:p-4">
      {parts.map((part) => (
        <li key={`${part.title} ${part.description}`} className="min-w-0 rounded-xl p-3 shadow-cap @2xl:p-3.5">
          <span className="block text-sm leading-snug font-medium wrap-anywhere @md:text-base">
            {part.title}
          </span>
          {part.description && (
            <span className="mt-0.5 block text-[0.8125rem] leading-snug opacity-80 *:wrap-anywhere *:whitespace-normal">
              <Text>{part.description}</Text>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
export function Text({ children }: { children: string }) {
  return children.split('`').map((part, i) =>
    i % 2 ? (
      <code key={i} className="text-[0.9em] wrap-anywhere">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
