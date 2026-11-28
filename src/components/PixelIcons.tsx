import React from 'react';
import type { PowerUpIconType } from '../data/portfolioData';

interface IconProps {
  className?: string;
}

export const PixelHeart: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 2H6V3H7V4H9V3H10V2H13V3H14V4H15V8H14V10H12V12H10V13H9V14H7V13H6V12H4V10H2V8H1V4H2V3H3V2Z"
      fill="#FF7EB6"
      stroke="currentColor"
      strokeWidth="1"
    />
    <rect x="3" y="4" width="2" height="2" fill="#FFD6E8" />
  </svg>
);

export const PixelStar: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 1H9V5H11V6H15V8H13V10H12V11H13V15H11V14H9V13H7V14H5V15H3V11H4V10H3V8H1V6H5V5H7V1Z"
      fill="#FFE169"
      stroke="currentColor"
      strokeWidth="1"
    />
    <rect x="7" y="4" width="1.5" height="2" fill="#FFF9DB" />
  </svg>
);

export const PixelCoin: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="1" width="8" height="14" rx="1" fill="#FFD166" stroke="currentColor" strokeWidth="1.2" />
    <rect x="2" y="3" width="12" height="10" rx="1" fill="#FFE699" stroke="currentColor" strokeWidth="1.2" />
    <rect x="7" y="5" width="2" height="6" fill="#E09F1F" />
  </svg>
);

export const PixelGamepad: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 20 14" fill="none" className={className} aria-hidden="true">
    <rect x="1" y="2" width="18" height="10" rx="2" fill="#D9C4FF" stroke="currentColor" strokeWidth="1.4" />
    <rect x="4" y="6" width="4" height="2" fill="currentColor" />
    <rect x="5" y="5" width="2" height="4" fill="currentColor" />
    <rect x="13" y="5" width="2" height="2" fill="#FF7EB6" />
    <rect x="15" y="7" width="2" height="2" fill="#6EE7B7" />
  </svg>
);

export const PixelSun: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="5" width="6" height="6" fill="#FFE169" stroke="currentColor" strokeWidth="1.2" />
    <rect x="7" y="1" width="2" height="2" fill="currentColor" />
    <rect x="7" y="13" width="2" height="2" fill="currentColor" />
    <rect x="1" y="7" width="2" height="2" fill="currentColor" />
    <rect x="13" y="7" width="2" height="2" fill="currentColor" />
    <rect x="2.5" y="2.5" width="2" height="2" fill="currentColor" />
    <rect x="11.5" y="2.5" width="2" height="2" fill="currentColor" />
    <rect x="2.5" y="11.5" width="2" height="2" fill="currentColor" />
    <rect x="11.5" y="11.5" width="2" height="2" fill="currentColor" />
  </svg>
);

export const PixelMoon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
    <path
      d="M6 2H9V4H7V6H6V10H7V12H10V13H12V14H6V13H4V11H3V5H4V3H6V2Z"
      fill="#C4B5FD"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <rect x="11" y="3" width="2" height="2" fill="#FFE169" />
    <rect x="13" y="6" width="1.5" height="1.5" fill="#FFE169" />
  </svg>
);

/**
 * Animated retro 8-bit character sprite representing Anjali ("Player One").
 */
export const PixelAvatarSprite: React.FC<{ waving?: boolean; className?: string }> = ({
  waving = false,
  className = 'w-16 h-16',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Hair back */}
    <rect x="6" y="3" width="12" height="10" fill="#2D223C" />
    <rect x="5" y="5" width="14" height="8" fill="#2D223C" />
    {/* Headphones / Pastel Ribbon */}
    <rect x="4" y="6" width="2" height="5" fill="#FF9EC7" stroke="#252136" strokeWidth="0.8" />
    <rect x="18" y="6" width="2" height="5" fill="#FF9EC7" stroke="#252136" strokeWidth="0.8" />
    <rect x="7" y="2" width="10" height="2" fill="#C4B5FD" stroke="#252136" strokeWidth="0.8" />
    {/* Face */}
    <rect x="7" y="6" width="10" height="8" fill="#F2B89B" />
    {/* Eyes */}
    <rect x="9" y="9" width="2" height="2" fill="#1D1B2A" />
    <rect x="13" y="9" width="2" height="2" fill="#1D1B2A" />
    {/* Blush */}
    <rect x="8" y="11" width="2" height="1" fill="#FF9EC7" />
    <rect x="14" y="11" width="2" height="1" fill="#FF9EC7" />
    {/* Smile */}
    <rect x="11" y="12" width="2" height="1" fill="#8C4A3E" />
    {/* Pastel Lavender Sweater */}
    <rect x="6" y="14" width="12" height="6" fill="#C4B5FD" stroke="#252136" strokeWidth="0.8" />
    {/* Heart emblem on sweater */}
    <rect x="11" y="16" width="2" height="2" fill="#FF7EB6" />
    {/* Arms */}
    <rect x="4" y="15" width="2" height="4" fill="#A6F0CC" stroke="#252136" strokeWidth="0.8" />
    {waving ? (
      <rect x="18" y="10" width="2" height="5" fill="#A6F0CC" stroke="#252136" strokeWidth="0.8" />
    ) : (
      <rect x="18" y="15" width="2" height="4" fill="#A6F0CC" stroke="#252136" strokeWidth="0.8" />
    )}
    {/* Legs / Shoes */}
    <rect x="8" y="20" width="3" height="2" fill="#252136" />
    <rect x="13" y="20" width="3" height="2" fill="#252136" />
  </svg>
);

export const PowerUpIcon: React.FC<{ type: PowerUpIconType; className?: string }> = ({
  type,
  className = 'w-7 h-7',
}) => {
  switch (type) {
    case 'creativity':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M10 2H14V6L8 12H4V8L10 2Z" fill="#FFBBD9" stroke="currentColor" strokeWidth="1.2" />
          <rect x="2" y="11" width="3" height="3" fill="#FFE169" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'uiux':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" fill="#D9C4FF" stroke="currentColor" strokeWidth="1.2" />
          <rect x="2" y="2" width="12" height="3" fill="#FFE169" stroke="currentColor" strokeWidth="1" />
          <rect x="4" y="7" width="4" height="5" fill="#FFFFFF" stroke="currentColor" strokeWidth="1" />
          <rect x="9" y="7" width="3" height="5" fill="#A6F0CC" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'htmlcss':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <rect x="1.5" y="2.5" width="13" height="11" fill="#B3DBFF" stroke="currentColor" strokeWidth="1.2" />
          <path d="M6 6L4 8L6 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
          <path d="M10 6L12 8L10 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
          <rect x="7.5" y="5.5" width="1.2" height="5" fill="currentColor" />
        </svg>
      );
    case 'javascript':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path
            d="M9 1H5L3 9H7L5 15L13 7H9L11 1H9Z"
            fill="#FFE169"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'communication':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path
            d="M2 3H14V11H7L4 14V11H2V3Z"
            fill="#A6F0CC"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <rect x="5" y="6.5" width="1.5" height="1.5" fill="currentColor" />
          <rect x="7.5" y="6.5" width="1.5" height="1.5" fill="currentColor" />
          <rect x="10" y="6.5" width="1.5" height="1.5" fill="currentColor" />
        </svg>
      );
    case 'problemSolving':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="4" width="6" height="6" fill="#FFC5A1" stroke="currentColor" strokeWidth="1.2" />
          <rect x="6" y="6" width="2" height="2" fill="#FFF" />
          <rect x="8" y="7" width="6" height="2" fill="#FFE169" stroke="currentColor" strokeWidth="1" />
          <rect x="12" y="9" width="2" height="3" fill="#FFE169" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'teamwork':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="3" width="5" height="5" fill="#FFBBD9" stroke="currentColor" strokeWidth="1.2" />
          <rect x="9" y="3" width="5" height="5" fill="#A6F0CC" stroke="currentColor" strokeWidth="1.2" />
          <rect x="1" y="9" width="7" height="4" fill="#D9C4FF" stroke="currentColor" strokeWidth="1.2" />
          <rect x="8" y="9" width="7" height="4" fill="#FFE169" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case 'learning':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="3" width="6" height="10" fill="#FFF" stroke="currentColor" strokeWidth="1.2" />
          <rect x="8" y="3" width="6" height="10" fill="#EFE7FF" stroke="currentColor" strokeWidth="1.2" />
          <rect x="4" y="6" width="2" height="1.5" fill="#D9C4FF" />
          <rect x="10" y="6" width="2" height="1.5" fill="#FF7EB6" />
          <rect x="10" y="9" width="2" height="1.5" fill="#A6F0CC" />
        </svg>
      );
  }
};
