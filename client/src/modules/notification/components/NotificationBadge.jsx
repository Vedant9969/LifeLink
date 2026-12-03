import React from 'react';

export default function NotificationBadge({ count = 0 }) {
  if (count <= 0) return null;

  const displayCount = count > 99 ? '99+' : count;

  return (
    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white ring-2 ring-white shadow-sm animate-pulse">
      {displayCount}
    </span>
  );
}
