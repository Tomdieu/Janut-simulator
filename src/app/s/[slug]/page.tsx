import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SimulatorApp from '@/SimulatorApp';
import { SITE_NAME, SITE_URL } from '@/data/seoPages';
import { getPublicShareSummary } from '@/lib/shareSummary';

type SharePageProps = {
  params: Promise<{ slug: string }>;
};

function metadataBase(): URL {
  return new URL((process.env.SITE_URL?.trim() || SITE_URL).replace(/\/+$/, ''));
}

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { slug } = await params;
  const share = await getPublicShareSummary(slug);
  if (!share) {
    return {
      metadataBase: metadataBase(),
      title: `Shared simulation not found — ${SITE_NAME}`,
      robots: { index: false, follow: false },
    };
  }

  const title = `${share.title} — ${share.flowchartType} flow simulation | ${SITE_NAME}`;
  const description = share.description;
  const url = `/s/${share.slug}`;
  return {
    metadataBase: metadataBase(),
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: SITE_NAME,
      type: 'website',
      title,
      description,
      url,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function Page({ params }: SharePageProps) {
  const { slug } = await params;
  const share = await getPublicShareSummary(slug);
  if (!share) notFound();

  return (
    <Suspense fallback={null}>
      <SimulatorApp />
    </Suspense>
  );
}
