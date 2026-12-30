import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { DocsClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/docs');

export default function Page() {
  return (
    <>
      <JsonLd path="/docs" />
      <DocsClient />
    </>
  );
}
