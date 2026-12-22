import React from 'react';
import { GENERATED_ASSETS } from '../../lib/assets';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark' | 'gold';
  subtitle?: string;
  showWordmark?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'light',
  subtitle,
  showWordmark = true,
  className = '',
}) => {
  const iconSize =
    size === 'sm' ? 'w-7 h-7 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  const titleColor =
    variant === 'dark'
      ? 'text-[#24201C]'
      : variant === 'gold'
        ? 'text-[#DFBA74]'
        : 'text-[#F7EFE2]';
  const subColor = variant === 'dark' ? 'text-[#756B61]' : 'text-[#A89E92]';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <div
        className={`${iconSize} overflow-hidden border border-[#DFBA74]/45 shadow-xs shrink-0 bg-[#1E1B18] ring-1 ring-black/15`}
      >
        <img
          src={GENERATED_ASSETS.brandIcon}
          alt="Logo e-Moment"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <p className={`font-serif font-semibold tracking-tight leading-none truncate ${titleSize} ${titleColor}`}>
            e-Moment
          </p>
          {subtitle && (
            <p className={`text-[11px] mt-0.5 truncate ${subColor}`}>{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
};
