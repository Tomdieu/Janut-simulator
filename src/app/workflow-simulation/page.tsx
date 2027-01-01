import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { SeoContentPage } from '@/components/SeoContentPage';
import { getContentPage } from '@/data/contentPages';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/workflow-simulation');

export default function Page() {
  const page = getContentPage('/workflow-simulation')!;
  return (
    <>
      <JsonLd path={page.path} faqs={page.faq} />
      <SeoContentPage page={page} />
    </>
  );
}
