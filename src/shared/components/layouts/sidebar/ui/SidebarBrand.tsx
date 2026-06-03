import { Link } from "react-router";

import { BrandIcon, BrandWordmark } from "@shared/components/shared/BrandLogo";
import { cn } from "@shared/lib/utils";

type SidebarBrandProps = {
  isCollapsed: boolean;
};

export const SidebarBrand = ({ isCollapsed }: SidebarBrandProps) => {
  return (
    <div className="flex h-14 items-center px-3">
      <Link
        to="/tasks"
        className={cn(
          "flex items-center",
          isCollapsed ? "md:w-full md:justify-center" : "",
          "gap-2 px-1",
          isCollapsed && "md:gap-0 md:px-0",
        )}
      >
        <BrandIcon size="sm" />
        <BrandWordmark size="sm" className={isCollapsed ? "md:hidden" : ""} />
      </Link>
    </div>
  );
};
