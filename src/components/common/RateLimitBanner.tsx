import React from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

interface RateLimitBannerProps {
  isRateLimited: boolean;
  countdown: number;
  resourceType?: string;
  className?: string;
}

export const RateLimitBanner: React.FC<RateLimitBannerProps> = ({
  isRateLimited,
  countdown,
  resourceType,
  className = '',
}) => {
  if (!isRateLimited) return null;

  const resourceMessage = resourceType ? ` for ${resourceType}` : '';

  const formatCountdown = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes > 0 && seconds > 0) {
      return `${minutes} minute${minutes === 1 ? '' : 's'} and ${seconds} second${seconds === 1 ? '' : 's'}`;
    }
    if (minutes > 0) {
      return `${minutes} minute${minutes === 1 ? '' : 's'}`;
    }
    return `${seconds} second${seconds === 1 ? '' : 's'}`;
  };

  return (
    <div className={`bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-center ${className}`}>
      <div className="flex flex-col items-center justify-center gap-1.5">
        <div className="flex items-center justify-center gap-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <p className="text-yellow-400 text-sm font-medium">
            Too many requests{resourceMessage}
          </p>
        </div>
        <p className="text-gray-400 text-xs">
          Please wait <span className="font-bold text-white tabular-nums">{formatCountdown(countdown)}</span> before trying again.
        </p>
      </div>
    </div>
  );
};

export default RateLimitBanner;