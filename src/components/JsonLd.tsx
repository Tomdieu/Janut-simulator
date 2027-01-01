import type { JsonLdFaqItem } from '../data/seoPages';
import { pageJsonLd } from '../lib/seoMetadata';

/** Server component that writes the Schema.org JSON-LD block for a page. */
export function JsonLd({
  path,
  faqs,
}: {
  path: string;
  faqs?: ReadonlyArray<JsonLdFaqItem>;
}) {
  const json = JSON.stringify(pageJsonLd(path, faqs)).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      data-seo="jsonld"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
