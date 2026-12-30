import type { Metadata } from 'next';
import { AdminClient } from '@/components/PublicPageClients';

export const metadata: Metadata = {
  title: 'Admin dashboard · Janut Simulator',
  description: 'Private admin area.',
  robots: 'noindex, nofollow',
};

export default function Page() {
  return <AdminClient />;
}
