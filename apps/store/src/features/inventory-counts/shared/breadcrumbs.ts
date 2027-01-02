import { clientRoutes } from '@/lib/client/routes';

export const inventoryCountsRootBreadcrumb = {
  href: clientRoutes.inventoryCounts,
  id: 'inventory-counts',
  label: 'Inventory counts',
} as const;
