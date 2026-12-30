import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { FaqClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/faq');

export default function Page() {
  return (
    <>
      <JsonLd path="/faq" />
      <FaqClient />
    </>
  );
}
