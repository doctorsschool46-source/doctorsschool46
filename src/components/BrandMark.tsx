import React from 'react';

interface BrandMarkProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ variant = 'dark', compact = false }) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#0B1F3A]';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`overflow-hidden rounded-lg border border-[#D4A017]/60 bg-[#0B1F3A] shrink-0 flex items-center justify-center ${
          compact ? 'h-9 w-9' : 'h-11 w-11'
        }`}
      >
        <img
          src="/assets/aistudio/photo_2026-12-21_04-16-34_bb8a8c82.jpg"
          alt="DOCTORS SCHOOL Logo"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </span>
      <span className={`font-extrabold tracking-tight text-base sm:text-lg whitespace-nowrap ${textColor}`}>
        DOCTORS SCHOOL
      </span>
    </span>
  );
};
