import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { DashboardClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/dashboard');

export default function Page() {
  return (
    <>
      <JsonLd path="/dashboard" />
      <DashboardClient />
    </>
  );
}
