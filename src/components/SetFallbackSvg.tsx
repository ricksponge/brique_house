interface SetFallbackSvgProps {
  setId: string;
  title: string;
  refCode: string;
}

export function SetFallbackSvg({ setId, title, refCode }: SetFallbackSvgProps) {
  const palette: Record<
    string,
    { roof: string; wall: string; accent: string; trim: string }
  > = {
    nord: {
      roof: '#b85a2d',
      wall: '#a66d42',
      accent: '#235e2c',
      trim: '#e7e2d8',
    },
    alsace: {
      roof: '#a9512b',
      wall: '#e6d3ad',
      accent: '#4a2e1f',
      trim: '#1f5c35',
    },
    bretagne: {
      roof: '#cf9e52',
      wall: '#8b9094',
      accent: '#547aa5',
      trim: '#d9d5cc',
    },
    provence: {
      roof: '#c66d37',
      wall: '#dcc69c',
      accent: '#8a82c9',
      trim: '#7d4ea6',
    },
    savoie: {
      roof: '#49535e',
      wall: '#8c5530',
      accent: '#9ea5ad',
      trim: '#eef2f6',
    },
  };

  const c = palette[setId] ?? palette.nord;

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center bg-[#d7d1c6] p-6 select-none"
      role="img"
      aria-label={`Illustration vectorielle — ${title}`}
    >
      <svg
        viewBox="0 0 400 280"
        className="h-full max-h-[260px] w-full max-w-[380px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Soft floor shadow */}
        <ellipse cx="200" cy="242" rx="158" ry="16" fill="rgba(24,20,16,0.16)" />

        {/* Black collector base */}
        <rect x="44" y="218" width="312" height="22" rx="3" fill="#14161a" />
        <rect x="48" y="214" width="304" height="6" fill="#237031" />
        <rect x="136" y="224" width="128" height="10" rx="1.5" fill="#090a0d" />
        <text
          x="200"
          y="231.5"
          textAnchor="middle"
          fill="#d4d7de"
          fontSize="6.5"
          fontFamily="monospace"
          letterSpacing="0.8"
        >
          {refCode}
        </text>

        {/* Main brick house facade */}
        <rect x="92" y="122" width="216" height="92" fill={c.wall} />
        {/* Brick horizontal courses */}
        {[134, 146, 158, 170, 182, 194, 206].map((y) => (
          <line
            key={y}
            x1="92"
            y1={y}
            x2="308"
            y2={y}
            stroke="rgba(0,0,0,0.14)"
            strokeWidth="1"
          />
        ))}

        {/* Pitched brick roof */}
        <polygon points="74,124 200,52 326,124" fill={c.roof} />
        <polygon points="84,124 200,60 316,124" fill="rgba(255,255,255,0.08)" />
        {/* Stud dots on roof */}
        {[120, 148, 176, 204, 232, 260, 280].map((x) => (
          <circle key={x} cx={x} cy="112" r="2.8" fill="rgba(0,0,0,0.16)" />
        ))}
        {[148, 176, 204, 232, 252].map((x) => (
          <circle key={x} cx={x} cy="96" r="2.6" fill="rgba(0,0,0,0.16)" />
        ))}

        {/* Chimney */}
        <rect x="116" y="64" width="18" height="32" fill={c.wall} />
        <rect x="114" y="61" width="22" height="4" fill={c.roof} />

        {/* Door & windows */}
        <rect x="184" y="156" width="32" height="58" rx="1" fill={c.trim} />
        <path d="M190 172 A10 10 0 0 1 210 172 Z" fill="#1f2530" />
        <rect x="118" y="148" width="38" height="30" rx="1" fill={c.trim} />
        <rect x="122" y="152" width="30" height="22" fill="#202733" />
        <rect x="244" y="148" width="38" height="30" rx="1" fill={c.trim} />
        <rect x="248" y="152" width="30" height="22" fill="#202733" />

        {/* Cypress / greenery silhouette */}
        <polygon points="228,214 236,88 244,214" fill={c.accent} />
        <polygon points="248,214 256,96 264,214" fill={c.accent} />
      </svg>
    </div>
  );
}
