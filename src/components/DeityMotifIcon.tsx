import React from 'react';
import type { DeityMotif } from '../utils/deityThemes';

interface DeityMotifIconProps {
  motif: DeityMotif;
  className?: string;
}

export const DeityMotifIcon: React.FC<DeityMotifIconProps> = ({ motif, className = 'w-6 h-6' }) => {
  switch (motif) {
    case 'shiva':
      // Subtle Trishul & Crescent Moon
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 4V28" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M10 8C10 13.5 12.5 16 16 16C19.5 16 22 13.5 22 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M10 8L8.5 10.5M22 8L23.5 10.5M16 4L14.5 6.5M16 4L17.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22.5 20.5A4.2 4.2 0 1 1 18.8 25.6A3.2 3.2 0 1 0 22.5 20.5Z" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'hanuman':
      // Warm Sacred Flame / Deepam Flame
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 4C16 4 23 11.2 23 18C23 22.2 19.9 25.5 16 25.5C12.1 25.5 9 22.2 9 18C9 11.2 16 4 16 4Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M16 12.5C16 12.5 19 15.8 19 18.8C19 20.8 17.7 22.2 16 22.2C14.3 22.2 13 20.8 13 18.8C13 15.8 16 12.5 16 12.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path d="M11 28H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'vinayaka':
      // Refined Lotus & Durva leaf motif
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6C13.5 11.5 13.5 17 16 21C18.5 17 18.5 11.5 16 6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 21C11 19.5 8 15 9.2 10.5C12.2 12.8 14.5 16.5 16 21Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 21C21 19.5 24 15 22.8 10.5C19.8 12.8 17.5 16.5 16 21Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 25C12.5 23.5 19.5 23.5 22 25" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'saibaba':
      // Brass Diya / Oil Lamp
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 6C16 6 19 9.5 19 12C19 13.7 17.7 15 16 15C14.3 15 13 13.7 13 12C13 9.5 16 6 16 6Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M6 18.5C8.5 24 12 26 16 26C20 26 23.5 24 26 18.5H6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 26L10.5 28.5H21.5L20 26" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'lakshmi':
      // Blooming Temple Lotus
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 5C13.8 10.2 13.5 15.8 16 21C18.5 15.8 18.2 10.2 16 5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 21C11 19 8.2 14.5 9.5 9.8C12.8 12.2 14.8 16.2 16 21Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 21C21 19 23.8 14.5 22.5 9.8C19.2 12.2 17.2 16.2 16 21Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 22C9.5 22.8 5.2 19.5 4.8 14.5C9.2 15.8 12.8 18.5 16 22Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16 22C22.5 22.8 26.8 19.5 27.2 14.5C22.8 15.8 19.2 18.5 16 22Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 26.5Q16 24.5 21 26.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'venkateswara':
      // Subtle Sacred Namam & Tilak
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9 7V18C9 22 12 25 16 25C20 25 23 22 23 18V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 7V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M13 27.5H19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'surya':
      // Radiant Rising Sun Rays
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="5.5" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M16 4V7.5M16 24.5V28M4 16H7.5M24.5 16H28M7.5 7.5L10 10M22 22L24.5 24.5M24.5 7.5L22 10M10 22L7.5 24.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
