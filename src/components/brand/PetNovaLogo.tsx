import React from 'react';

interface PetNovaLogoProps {
  variant?: 'full' | 'icon' | 'white';
  className?: string;
}

export function PetNovaLogo({ variant = 'full', className = '' }: PetNovaLogoProps) {
  const isWhite = variant === 'white';
  const iconBg = isWhite ? '#FFFFFF' : '#087F78';
  const pawPad = isWhite ? '#087F78' : '#FFFFFF';
  const toeColor = isWhite ? '#E8F7F4' : '#E8F7F4';
  const crossColor = '#FF8066';
  const wordmarkColor = isWhite ? '#FFFFFF' : '#263B46';
  const accentColor = isWhite ? '#E8F7F4' : '#087F78';

  const mark = (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="w-9 h-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill={iconBg} />
      <ellipse cx="15" cy="17" rx="3.4" ry="4.2" transform="rotate(-12 15 17)" fill={isWhite ? '#159D91' : toeColor} />
      <ellipse cx="24" cy="13" rx="3.4" ry="4.2" fill={isWhite ? '#159D91' : toeColor} />
      <ellipse cx="33" cy="17" rx="3.4" ry="4.2" transform="rotate(12 33 17)" fill={isWhite ? '#159D91' : toeColor} />
      <path
        d="M24 20.5c-6.4 0-11.2 5.1-11.2 10.8 0 3.6 2.7 6.4 6.1 6.4 1.9 0 3.5-.75 5.1-.75s3.2.75 5.1.75c3.4 0 6.1-2.8 6.1-6.4 0-5.7-4.8-10.8-11.2-10.8z"
        fill={pawPad}
      />
      <path
        d="M22.5 25h3v3.4H29v3h-3.5V35h-3v-3.6H19v-3h3.5V25z"
        fill={crossColor}
      />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{mark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {mark}
      <span className="font-display text-xl font-bold tracking-tight" style={{ color: wordmarkColor }}>
        Pet<span style={{ color: accentColor }}>Nova</span>
      </span>
    </span>
  );
}
