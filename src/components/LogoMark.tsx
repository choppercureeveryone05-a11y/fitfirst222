import React from 'react';

interface LogoMarkProps {
  className?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="12" fill="#4C1D95" />
    <path
      d="M24.8 11.2a6.2 6.2 0 0 0-7.7 7.8l-6.4 6.4a2.2 2.2 0 0 0 3.1 3.1l6.4-6.4a6.2 6.2 0 0 0 7.8-7.7l-3.3 3.3-2.9-.8-.8-2.9 3.8-2.8Z"
      fill="#EDE9FE"
    />
    <circle cx="29.5" cy="29.5" r="4.5" fill="#E85A4F" />
  </svg>
);
