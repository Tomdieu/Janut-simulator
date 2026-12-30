import { Suspense } from 'react';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import SimulatorApp from '@/SimulatorApp';
import { pageMetadata } from '@/lib/seoMetadata';

export const metadata: Metadata = pageMetadata('/simulator');

export default function Page() {
  return (
    <>
      <JsonLd path="/simulator" />
      <Suspense fallback={null}>
        <SimulatorApp />
      </Suspense>
    </>
  );
}
