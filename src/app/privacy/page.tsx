import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { PrivacyClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/privacy');

export default function Page() {
  return (
    <>
      <JsonLd path="/privacy" />
      <PrivacyClient />
    </>
  );
}
