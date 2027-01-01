import { ImageResponse } from 'next/og';
import { SITE_NAME } from '@/data/seoPages';
import { getPublicShareSummary } from '@/lib/shareSummary';

export const alt = 'Shared flow simulation on Janut Simulator';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

type ImageProps = {
  params: Promise<{ slug: string }>;
};

export default async function Image({ params }: ImageProps) {
  const { slug } = await params;
  const share = await getPublicShareSummary(slug).catch(() => null);

  const title = share?.title || 'Shared flow simulation';
  const description =
    share?.description || 'Run and explore this flow step by step on Janut Simulator.';
  const type = share?.flowchartType || 'process';
  const meta = share
    ? `${share.nodeCount} nodes · ${share.edgeCount} edges${share.ownerName ? ` · by ${share.ownerName}` : ''}`
    : 'Flow simulator';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0c4a6e 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              padding: '8px 20px',
              borderRadius: '999px',
              background: '#0ea5e9',
              color: '#f8fafc',
              fontSize: '24px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '2px',
            }}
          >
            {type} simulation
          </div>
          <div style={{ fontSize: '26px', color: '#94a3b8' }}>{SITE_NAME}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              fontSize: title.length > 48 ? '64px' : '80px',
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: '-2px',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '30px',
              lineHeight: 1.4,
              color: '#cbd5e1',
              maxWidth: '1000px',
            }}
          >
            {description.length > 160 ? `${description.slice(0, 157)}…` : description}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', color: '#94a3b8' }}>
          <div>{meta}</div>
          <div>janut.vercel.app</div>
        </div>
      </div>
    ),
    size
  );
}
