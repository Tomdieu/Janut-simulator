import type { CSSProperties, ReactNode } from 'react';

const siteUrl = (process.env.SITE_URL?.trim() || 'https://janut.vercel.app').replace(/\/+$/, '');
const logoUrl = `${siteUrl}/favicon-192x192.png`;

const pageStyle: CSSProperties = {
  backgroundColor: '#f3f4f6',
  color: '#18181b',
  fontFamily: 'Arial, Helvetica, sans-serif',
  margin: 0,
  padding: '40px 16px',
};

const cardStyle: CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e4e4e7',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '560px',
  overflow: 'hidden',
};

const headingStyle: CSSProperties = {
  color: '#18181b',
  fontSize: '28px',
  fontWeight: 700,
  letterSpacing: '-0.5px',
  lineHeight: '36px',
  margin: '0 0 16px',
};

const paragraphStyle: CSSProperties = {
  color: '#52525b',
  fontSize: '16px',
  lineHeight: '26px',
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
        <div
          style={{
            display: 'none',
            fontSize: '1px',
            lineHeight: '1px',
            maxHeight: 0,
            maxWidth: 0,
            opacity: 0,
            overflow: 'hidden',
          }}
        >
          {preview}
        </div>
        <table
          role="presentation"
          width="100%"
          cellPadding="0"
          cellSpacing="0"
          style={{ margin: '0 auto', maxWidth: '560px' }}
        >
          <tbody>
            <tr>
              <td style={cardStyle}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding="0"
                  cellSpacing="0"
                  style={{ borderBottom: '1px solid #e4e4e7' }}
                >
                  <tbody>
                    <tr>
                      <td style={{ padding: '24px 32px' }}>
                        <a
                          href={siteUrl}
                          style={{
                            color: '#18181b',
                            display: 'inline-block',
                            textDecoration: 'none',
                          }}
                        >
                          <img
                            src={logoUrl}
                            width="40"
                            height="40"
                            alt="Janut Simulator"
                            style={{
                              border: 0,
                              borderRadius: '10px',
                              display: 'inline-block',
                              marginRight: '12px',
                              verticalAlign: 'middle',
                            }}
                          />
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '17px',
                              fontWeight: 700,
                              lineHeight: '40px',
                              verticalAlign: 'middle',
                            }}
                          >
                            Janut Simulator
                          </span>
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div style={{ padding: '36px 32px 32px' }}>{children}</div>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding="0"
                  cellSpacing="0"
                  style={{
                    backgroundColor: '#fafafa',
                    borderTop: '1px solid #e4e4e7',
                  }}
                >
                  <tbody>
                    <tr>
                      <td
                        style={{
                          color: '#71717a',
                          fontSize: '13px',
                          lineHeight: '21px',
                          padding: '22px 32px',
                          textAlign: 'center',
                        }}
                      >
                        <p style={{ margin: '0 0 6px' }}>
                          This is an automated message from Janut Simulator.
                        </p>
                        <a
                          href={siteUrl}
                          style={{ color: '#52525b', fontWeight: 600, textDecoration: 'none' }}
                        >
                          Visit Janut Simulator
                        </a>
                        <p style={{ margin: '10px 0 0' }}>
                          © {new Date().getFullYear()} Janut Simulator
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

export const emailStyles = {
  button: {
    backgroundColor: '#18181b',
    borderRadius: '7px',
    color: '#ffffff',
    display: 'inline-block',
    fontSize: '15px',
    fontWeight: 700,
    lineHeight: '20px',
    padding: '13px 20px',
    textDecoration: 'none',
  } satisfies CSSProperties,
  heading: headingStyle,
  label: {
    color: '#71717a',
    fontSize: '12px',
    fontWeight: 700,
    letterSpacing: '1.2px',
    lineHeight: '18px',
    margin: '0 0 12px',
    textTransform: 'uppercase',
  } satisfies CSSProperties,
  paragraph: paragraphStyle,
};
