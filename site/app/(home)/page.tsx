import type { Metadata } from 'next';
import { content, HomePage } from '@/components/home-page';

export const metadata: Metadata = {
  description: content.description,
};

export default function Page() {
  return <HomePage />;
}
