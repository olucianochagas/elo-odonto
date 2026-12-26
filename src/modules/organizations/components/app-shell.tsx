"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
  UserSquare2,
  Wallet,
} from "lucide-react";
import { signOutAction } from "@/modules/auth/application/actions";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";
import { cn } from "@/shared/lib/utils";
import type { OrganizationRole } from "@/shared/types/database";
import type { UserOrganizationSummary } from "../application/tenant-context";
import { formatCro, ROLE_LABELS_PT_BR } from "../domain/roles";
import { WorkspaceSwitcher } from "./workspace-switcher";

interface AppShellProps {
  orgSlug: string;
  organizationName: string;
  unitName: string | null;
  userName: string;
  userEmail: string;
  userRole: OrganizationRole;
  croNumber: string | null;
  croUf: string | null;
  organizations: UserOrganizationSummary[];
  children: React.ReactNode;
}

export function AppShell({
  orgSlug,
  unitName,
  userName,
  userEmail,
  userRole,
  croNumber,
  croUf,
  organizations,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const croFormatted = formatCro(croNumber, croUf);

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const navItems = [
    {
      href: `/app/${orgSlug}`,
      label: "Visão Geral",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: `/app/${orgSlug}/appointments`,
      label: "Agenda",
      icon: CalendarDays,
      exact: false,
    },
    {
      href: `/app/${orgSlug}/patients`,
      label: "Pacientes e Prontuários",
      icon: UserSquare2,
      exact: false,
    },
    {
      href: `/app/${orgSlug}/financial`,
      label: "Financeiro",
      icon: Wallet,
      exact: false,
    },
    {
      href: `/app/${orgSlug}/team`,
      label: "Equipe e Acessos",
      icon: Users,
      exact: false,
    },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-68 shrink-0 flex-col border-r bg-card md:flex">
        <div className="flex h-16 items-center gap-2 border-b px-5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">
              Elô Odonto
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Conectando o cuidado ao crescimento
            </p>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <WorkspaceSwitcher
            activeSlug={orgSlug}
            organizations={organizations}
          />
          {unitName ? (
            <p className="px-1 text-xs text-muted-foreground">
              Unidade: <span className="font-medium text-foreground">{unitName}</span>
            </p>
          ) : null}
        </div>

        <Separator />

        <nav
          aria-label="Navegação principal"
          className="flex-1 space-y-1 p-3"
        >
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Separator />

        <div className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>{initials || "EO"}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {userEmail}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <Badge variant="secondary" className="text-[10px]">
                  {ROLE_LABELS_PT_BR[userRole]}
                </Badge>
                {croFormatted ? (
                  <Badge variant="outline" className="text-[10px]">
                    {croFormatted}
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          <form action={signOutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2"
            >
              <LogOut className="size-4" />
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b bg-card/95 px-4 backdrop-blur md:px-6">
          <div className="flex min-w-0 items-center gap-3 md:hidden">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </div>
            <span className="truncate text-sm font-bold">Elô Odonto</span>
          </div>
          <nav
            aria-label="Navegação rápida"
            className="flex items-center gap-2 overflow-x-auto md:hidden"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
