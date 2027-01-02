import { activeBranchClassName, activeBranchPathClassName } from './classNames';
import type { SidebarNavigationItem } from './types';
import { useSidebarNavigationBranchGeometry } from './useSidebarNavigationBranchGeometry';
import { getBranchPath, isItemBranchActive } from './utils';

type SidebarNavigationActiveBranchProps = {
  items: SidebarNavigationItem[];
};

/**
 * Decorative line from the parent row to the active item, drawn over the
 * static tree lines. Must follow the item list in its positioned container.
 */
export const SidebarNavigationActiveBranch = ({
  items,
}: SidebarNavigationActiveBranchProps) => {
  const { svgRef, geometry } = useSidebarNavigationBranchGeometry();

  return (
    <svg
      aria-hidden="true"
      className={activeBranchClassName}
      data-slot="sidebar-navigation-active-branch"
      ref={svgRef}
    >
      {geometry.itemTops.slice(0, items.length).map((itemTop, index) => {
        const item = items[index];

        // Every item keeps its path, so a newly active one draws from the
        // parent row instead of moving from the previous item.
        return (
          <path
            className={activeBranchPathClassName}
            d={getBranchPath({ bulletSize: geometry.bulletSize, itemTop })}
            data-active={isItemBranchActive(item) || undefined}
            key={item.id}
            pathLength={1}
          />
        );
      })}
    </svg>
  );
};
