import React from "react";

interface NiexLogoProps {
  size?: number;
  className?: string;
}

export const NiexLogo: React.FC<NiexLogoProps> = ({ size = 28, className = "" }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        className="fill-neutral-950 dark:fill-white"
      />
      <path
        d="M16.2 7.5C17.4 10.6 20.5 12.2 20.5 16.3C20.5 19.6 18.2 22.5 15.8 22.5C13.4 22.5 11.5 20.4 11.5 17.5C11.5 15.2 12.8 13.7 13.7 12.7C13.9 14.3 14.8 15.1 15.6 14.9C16.5 14.7 16.8 12.7 16.2 7.5Z"
        className="fill-white dark:fill-black"
      />
      <circle cx="14" cy="18.2" r="1.1" className="fill-neutral-950 dark:fill-white" />
      <circle cx="17.8" cy="18.2" r="1.1" className="fill-neutral-950 dark:fill-white" />
    </svg>
  );
};

export const NiexAIEmblem: React.FC<NiexLogoProps> = ({ size = 24, className = "" }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="16"
        cy="16"
        r="13"
        className="stroke-neutral-950 dark:stroke-white"
        strokeWidth="2"
      />
      <path
        d="M16 7.5C19.5 11 21 13.8 21 17C21 20 18.8 22.5 16 22.5C13.2 22.5 11 20 11 17C11 13.8 12.5 11 16 7.5Z"
        className="fill-neutral-950 dark:fill-white"
      />
      <circle cx="16" cy="17.2" r="2.2" className="fill-white dark:fill-black" />
    </svg>
  );
};
