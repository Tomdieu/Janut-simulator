import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { ContactClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/contact');

export default function Page() {
  return (
    <>
      <JsonLd path="/contact" />
      <ContactClient />
    </>
  );
}
