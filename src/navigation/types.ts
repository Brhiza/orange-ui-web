import type React from 'react';

export interface OrangeNavItem {
  id: string;
  label: string;
  icon: (selected: boolean) => React.ReactNode;
  badgeCount?: number;
}
