import { useLayoutEffect, useRef, useState } from 'react';

type BranchGeometry = {
  bulletSize: number;
  itemTops: number[];
};

const isSameGeometry = (left: BranchGeometry, right: BranchGeometry) =>
  left.bulletSize === right.bulletSize &&
  left.itemTops.length === right.itemTops.length &&
  left.itemTops.every((itemTop, index) => itemTop === right.itemTops[index]);

export const useSidebarNavigationBranchGeometry = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [geometry, setGeometry] = useState<BranchGeometry>({
    bulletSize: 0,
    itemTops: [],
  });

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const list = svg?.previousElementSibling;

    if (!svg || !list) return;

    const update = () => {
      const nextGeometry = {
        bulletSize: svg.getBoundingClientRect().width,
        itemTops: Array.from(list.children, (item) =>
          item instanceof HTMLElement ? item.offsetTop : 0
        ),
      };

      setGeometry((previous) =>
        isSameGeometry(previous, nextGeometry) ? previous : nextGeometry
      );
    };

    // Expanding a nested branch moves the items below it and resizes the list.
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(list);
    update();

    return () => resizeObserver.disconnect();
  }, []);

  return { svgRef, geometry };
};
