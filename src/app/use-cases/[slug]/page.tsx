import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { SeoContentPage } from '@/components/SeoContentPage';
import { USE_CASE_PATHS, getContentPageBySlug } from '@/data/contentPages';
import { pageMetadata } from '@/lib/seoMetadata';

export const dynamicParams = false;

export function generateStaticParams() {
  return USE_CASE_PATHS.map((path) => ({
    slug: path.slice('/use-cases/'.length),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getContentPageBySlug('/use-cases', slug);
  if (!page) return {};
  return pageMetadata(page.path);
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getContentPageBySlug('/use-cases', slug);
  if (!page) notFound();
  return (
    <>
      <JsonLd path={page.path} faqs={page.faq} />
      <SeoContentPage page={page} />
    </>
  );
}
