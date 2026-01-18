'use client';

import React from 'react';
import { useAIBrainStatus } from '@/context/AIBrainStatusContext';
import { Info, X } from 'lucide-react';
import { useState } from 'react';

export function AIBrainStatusBanner() {
  const { isAvailable } = useAIBrainStatus();
  const [dismissed, setDismissed] = useState(false);

  if (isAvailable || dismissed) {
    return null;
  }

  return (
    <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/50 px-4 py-2">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
          <Info className="h-4 w-4 flex-shrink-0" />
          <span>Personalization temporarily unavailable</span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-200 p-1"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default AIBrainStatusBanner;
