import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { McpClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/mcp');

export default function Page() {
  return (
    <>
      <JsonLd path="/mcp" />
      <McpClient />
    </>
  );
}
