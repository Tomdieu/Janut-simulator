import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { SeoContentPage } from '@/components/SeoContentPage';
import { getContentPage } from '@/data/contentPages';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/system-logic-modeling');

export default function Page() {
  const page = getContentPage('/system-logic-modeling')!;
  return (
    <>
      <JsonLd path={page.path} faqs={page.faq} />
      <SeoContentPage page={page} />
    </>
  );
}
