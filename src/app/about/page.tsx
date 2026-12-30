import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { AboutClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/about');

export default function Page() {
  return (
    <>
      <JsonLd path="/about" />
      <AboutClient />
    </>
  );
}
