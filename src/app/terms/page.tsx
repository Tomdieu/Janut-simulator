import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { TermsClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/terms');

export default function Page() {
  return (
    <>
      <JsonLd path="/terms" />
      <TermsClient />
    </>
  );
}
