import type { CSSProperties, ReactNode } from 'react';

const pageStyle: CSSProperties = {
  backgroundColor: '#f4f6f8',
  color: '#172033',
  fontFamily: 'Arial, sans-serif',
  margin: 0,
  padding: '32px 16px',
};

const cardStyle: CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e5e9ef',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '520px',
  padding: '32px',
};

const headingStyle: CSSProperties = {
  fontSize: '24px',
  fontWeight: 700,
  lineHeight: '32px',
  margin: '0 0 20px',
};

const paragraphStyle: CSSProperties = {
  fontSize: '16px',
  lineHeight: '24px',
  margin: '0 0 16px',
};

interface EmailLayoutProps {
  preview: string;
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{preview}</title>
      </head>
      <body style={pageStyle}>
        <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden', opacity: 0 }}>
          {preview}
        </div>
        <main style={cardStyle}>
          <p style={{ ...paragraphStyle, color: '#2563eb', fontWeight: 700, marginBottom: 24 }}>
            Janut Simulator
          </p>
          {children}
          <p style={{ ...paragraphStyle, color: '#64748b', fontSize: 13, margin: '28px 0 0' }}>
            This is an automated message from Janut Simulator.
          </p>
        </main>
      </body>
    </html>
  );
}

export const emailStyles = {
  heading: headingStyle,
  paragraph: paragraphStyle,
};
