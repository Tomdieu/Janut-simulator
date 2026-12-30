import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { LandingClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/');

export default function Page() {
  return (
    <>
      <JsonLd path="/" />
      <LandingClient />
    </>
  );
}
