"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClockCounterClockwise,
  GearSix,
  House,
  NotePencil,
  PlugsConnected,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: House },
  { href: "/editor", label: "Editor", icon: NotePencil },
  { href: "/history", label: "Histórico", icon: ClockCounterClockwise },
  { href: "/integrations", label: "Integrações", icon: PlugsConnected },
  { href: "/settings", label: "Configurações", icon: GearSix },
] as const;

export function NavLinks({ orientation = "vertical" }: { orientation?: "vertical" | "horizontal" }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className={cn(
        orientation === "vertical"
          ? "flex flex-col gap-1.5"
          : "flex items-center gap-1 overflow-x-auto"
      )}
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-[6px] px-3 py-2 text-[14px] font-medium leading-5 transition-colors duration-150 whitespace-nowrap",
              isActive
                ? "bg-[#111a29] text-[#f8fafc] border border-[#aa60ee]/40"
                : "text-[#94a3b8] border border-transparent hover:text-[#f8fafc] hover:bg-[#091122]"
            )}
          >
            <Icon
              size={18}
              weight={isActive ? "regular" : "light"}
              className={isActive ? "text-[#c392f2]" : undefined}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
