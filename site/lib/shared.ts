import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'hemo';
export const siteUrl = 'https://hemo.kartik-labhshetwar.workers.dev';
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  user: 'KartikLabhshetwar',
  repo: 'hemo',
  branch: 'main',
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'image.png'];

  return { segments, url: getImageUrl(segments, page.locale) };
}
