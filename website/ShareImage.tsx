import { ImageResponse } from 'next/og';
import { installCommand, site } from '@/grantha.config';

const size = { width: site.shareImage.width, height: site.shareImage.height };

export const shareImage = () =>
  new ImageResponse(
    <div
      style={{
        display: 'flex',
        position: 'relative',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: '62px 72px',
        color: '#201e1c',
        backgroundColor: '#fffcf8',
      }}
    >
      <svg
        width="1200"
        height="630"
        viewBox="0 0 1200 630"
        style={{ position: 'absolute', top: 0, left: 76 }}
      >
        <path
          d="M1320 192C1196 328 1014 39 895 215C762 412 1193 389 1131 180C1063 -47 733 146 909 429C986 554 1170 477 1062 704"
          fill="none"
          stroke="#ff7626"
          strokeWidth="56"
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          fontSize: 42,
          fontWeight: 700,
          letterSpacing: -1.9,
          WebkitTextStroke: '1.6px #201e1c',
        }}
      >
        <svg width="54" height="54" viewBox="0 0 32 32" style={{ marginRight: 13 }}>
          <path fill="#ff7826" d="M14.5 2a3 3 0 0 1 3 0L31 9.3l-15 8L1 9.3Z" />
          <path fill="#f26211" d="M1 15.8 5.3 13.5 16 19.2l10.7-5.7 4.3 2.3-15 8Z" />
          <path
            fill="#dc4b04"
            d="m1 22.3 4.3-2.3L16 25.7 26.7 20l4.3 2.3-13.5 7.3a3 3 0 0 1-3 0Z"
          />
        </svg>
        {site.brand}
        <span
          style={{
            marginLeft: 32,
            border: '2px solid #ffcca4',
            backgroundColor: '#fff4ea',
            borderRadius: 80,
            fontSize: 21,
            WebkitTextStroke: '0.4px #a73d06',
            color: '#a73d06',
            letterSpacing: -0.2,
            padding: '8px 18px',
          }}
        >
          Open Source · MIT License
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 85,
          fontWeight: 700,
          lineHeight: 1.06,
          letterSpacing: -4.1,
          WebkitTextStroke: '3.4px #201e1c',
          marginTop: 89,
        }}
      >
        <span>Create API docs</span>
        <span>with a live playground.</span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          marginTop: 'auto',
          fontSize: 26,
          color: '#52504e',
        }}
      >
        <span
          style={{
            background: '#201e1c',
            color: '#fff',
            padding: '12px 23px',
            marginRight: 32,
            borderRadius: 13,
          }}
        >
          {installCommand}
        </span>
        OpenAPI + MDX on Next.js
      </div>
    </div>,
    size
  );
