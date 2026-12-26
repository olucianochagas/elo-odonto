"use client";

import Link from "next/link";
import { Building2, Check, ChevronsUpDown } from "lucide-react";
import type { UserOrganizationSummary } from "../application/tenant-context";
import { ROLE_LABELS_PT_BR } from "../domain/roles";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

export function WorkspaceSwitcher({
  activeSlug,
  organizations,
}: {
  activeSlug: string;
  organizations: UserOrganizationSummary[];
}) {
  const active = organizations.find((o) => o.slug === activeSlug) ?? organizations[0];

  if (!active) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between gap-2 px-3"
          aria-label="Trocar de clínica"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Building2 className="size-4 shrink-0 text-primary" />
            <span className="truncate font-medium">{active.name}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="start">
        <DropdownMenuLabel>Suas clínicas</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.map((org) => (
          <DropdownMenuItem key={org.organizationId} asChild>
            <Link
              href={`/app/${org.slug}`}
              className="flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{org.name}</p>
                <p className="text-xs text-muted-foreground">
                  {ROLE_LABELS_PT_BR[org.role]}
                </p>
              </div>
              {org.slug === activeSlug ? (
                <Check className="size-4 shrink-0 text-primary" />
              ) : null}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
