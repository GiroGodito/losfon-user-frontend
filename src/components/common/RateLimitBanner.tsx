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
    if (totalSeconds >= 60) {
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${totalSeconds} second${totalSeconds === 1 ? '' : 's'}`;
  };

  return (
    <div className={`bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
        <div className="text-left">
          <p className="text-yellow-400 text-sm font-medium">
            Too many requests{resourceMessage}
          </p>
          <p className="text-gray-400 text-xs mt-0.5">
            Please wait <span className="font-bold text-white tabular-nums">{formatCountdown(countdown)}</span> before trying again.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RateLimitBanner;