import React, { useState } from 'react';

interface UserAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export function UserAvatar({ src, name, sizeClass = 'w-9 h-9' }: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (!src || imgFailed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} rounded-full bg-[#365F8B] dark:bg-[#172D50] text-white dark:text-white border border-[#7CA9DB]/45 dark:border-[#76A9E0]/35 flex items-center justify-center font-label text-label-sm font-semibold shrink-0`}
      >
        {initials || 'GL'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-[#7CA9DB]/45 dark:border-[#76A9E0]/35 shrink-0`}
    />
  );
}
