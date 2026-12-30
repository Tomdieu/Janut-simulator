import type { Metadata } from 'next';
import { AdminClient } from '@/components/PublicPageClients';

export const metadata: Metadata = {
  title: 'MCP access · Admin · Janut Simulator',
};

export default function Page() {
  return <AdminClient />;
}
