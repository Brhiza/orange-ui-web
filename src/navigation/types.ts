import type React from 'react';

export interface OrangeNavItem {
  id: string;
  label: string;
  icon: React.ReactNode | ((selected: boolean) => React.ReactNode);
  badgeCount?: number;
}
