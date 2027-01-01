import type { Metadata } from 'next';
import { ProfileClient } from '@/components/PublicPageClients';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/profile');

export default function Page() {
  return <ProfileClient />;
}
