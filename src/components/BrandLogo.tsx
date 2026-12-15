import React from 'react';

interface BrandLogoProps {
  /** アイコン部分のサイズ (px) */
  size?: number;
  /** 'tile' = 濃紺角丸タイル付き（ホーム画面・明るい背景向け） / 'mark' = シンボル単体（濃紺サイドバー・ダーク背景向け） */
  variant?: 'tile' | 'mark';
  /** ライト背景上で variant="mark" を使う場合に左ブレードを濃紺にする */
  surface?: 'dark' | 'light';
  className?: string;
}

/**
 * Ainance Official Brand Mark (PRO-01: Architectural A Prism)
 * Executive Cobalt デザインシステム準拠の精密幾何学ベクターロゴ
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 36,
  variant = 'tile',
  surface = 'dark',
  className = '',
}) => {
  const leftBladeFill = variant === 'tile' || surface === 'dark' ? '#FFFFFF' : '#0F172A';

  if (variant === 'tile') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label="Ainance"
      >
        <defs>
          <linearGradient id="ainance-tile-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#111C33" />
            <stop offset="1" stopColor="#0B1120" />
          </linearGradient>
          <linearGradient id="ainance-teal" x1="20" y1="20" x2="34" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2DD4BF" />
            <stop offset="1" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient id="ainance-cobalt" x1="34" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563EB" />
            <stop offset="1" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="14" fill="url(#ainance-tile-bg)" />
        {/* Inner Teal Facet */}
        <polygon points="32,20 32,35.5 19.5,46" fill="url(#ainance-teal)" />
        {/* Right Cobalt Blade */}
        <polygon points="37,9.5 55.5,54.5 44.5,54.5 32,23" fill="url(#ainance-cobalt)" />
        {/* Horizontal Cobalt Crossbar */}
        <polygon points="32,35.5 47.5,35.5 51.8,46 19.5,46" fill="#3B82F6" />
        {/* Left White Architectural Blade */}
        <polygon points="27,9.5 37,9.5 19.5,54.5 8.5,54.5" fill={leftBladeFill} />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Ainance"
    >
      <defs>
        <linearGradient id="ainance-teal-m" x1="18" y1="16" x2="34" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2DD4BF" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="ainance-cobalt-m" x1="34" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {/* Inner Teal Facet */}
      <polygon points="32,17 32,36 17.5,48.5" fill="url(#ainance-teal-m)" />
      {/* Right Cobalt Blade */}
      <polygon points="37.5,5 59,59 46.5,59 32,21" fill="url(#ainance-cobalt-m)" />
      {/* Horizontal Cobalt Crossbar */}
      <polygon points="32,36 49.8,36 54.8,48.5 17.5,48.5" fill="#3B82F6" />
      {/* Left Architectural Blade */}
      <polygon points="26.5,5 37.5,5 17.5,59 5,59" fill={leftBladeFill} />
    </svg>
  );
};

export default BrandLogo;
