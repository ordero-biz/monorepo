import { clientRoutes } from '@/lib/client/routes';

export const lossesRootBreadcrumb = {
  href: clientRoutes.losses,
  id: 'losses',
  label: 'Losses',
} as const;
