import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { SeoContentPage } from '@/components/SeoContentPage';
import { getContentPage } from '@/data/contentPages';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/learn');

export default function Page() {
  const page = getContentPage('/learn')!;
  return (
    <>
      <JsonLd path={page.path} faqs={page.faq} />
      <SeoContentPage page={page} />
    </>
  );
}
