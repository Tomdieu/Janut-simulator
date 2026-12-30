import type { Metadata } from 'next';
import { AdminClient } from '@/components/PublicPageClients';

export const metadata: Metadata = {
  title: 'Users · Admin · Janut Simulator',
};

export default function Page() {
  return <AdminClient />;
}
