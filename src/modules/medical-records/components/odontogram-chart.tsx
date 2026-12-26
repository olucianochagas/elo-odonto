"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import type {
  DentitionType,
  OdontogramCondition,
  OdontogramStatus,
  ToothSurface,
} from "@/shared/types/database";
import { recordOdontogramEntryAction } from "../application/actions";
import {
  buildOdontogramState,
  DECIDUOUS_QUADRANTS,
  getConditionMeta,
  getSurfaceLabelPtBr,
  isUpperTooth,
  ODONTOGRAM_CONDITIONS,
  ODONTOGRAM_STATUS_LABELS_PT_BR,
  PERMANENT_QUADRANTS,
  TOOTH_SURFACES,
  type OdontogramEntryItem,
  type ToothSurfaceStateMap,
} from "../domain/odontogram";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

function ToothDiagram({
  toothFdi,
  surfaces,
  onSelectSurface,
  disabled,
}: {
  toothFdi: number;
  surfaces: ToothSurfaceStateMap;
  onSelectSurface: (toothFdi: number, surface: ToothSurface) => void;
  disabled: boolean;
}) {
  const upper = isUpperTooth(toothFdi);
  const topSurface: ToothSurface = "V";
  const bottomSurface: ToothSurface = upper ? "P" : "L";
  const leftSurface: ToothSurface = "M";
  const rightSurface: ToothSurface = "D";
  const centerSurface: ToothSurface = "O";

  const wholeEntry = surfaces.whole;
  const fillFor = (surface: ToothSurface) => {
    const entry = surfaces[surface] ?? wholeEntry;
    return entry ? getConditionMeta(entry.condition).fillClass : "fill-card";
  };

  const renderSurfacePolygon = (
    surface: ToothSurface,
    points: string,
    label: string,
  ) => (
    <polygon
      points={points}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`Dente ${toothFdi}, face ${label}`}
      className={cn(
        fillFor(surface),
        "stroke-border stroke-[1.2] transition-opacity focus:outline-none focus:stroke-primary focus:stroke-[2]",
        !disabled && "cursor-pointer hover:opacity-80",
      )}
      onClick={() => !disabled && onSelectSurface(toothFdi, surface)}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelectSurface(toothFdi, surface);
        }
      }}
    />
  );

  const hasAnyEntry = Object.keys(surfaces).length > 0;

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelectSurface(toothFdi, "whole")}
        aria-label={`Dente ${toothFdi}, dente inteiro`}
        className={cn(
          "rounded px-1 text-[11px] font-mono font-semibold transition-colors",
          hasAnyEntry
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          !disabled && "cursor-pointer",
        )}
      >
        {toothFdi}
      </button>
      <svg
        viewBox="0 0 40 40"
        className="size-10 shrink-0"
        role="group"
        aria-label={`Faces do dente ${toothFdi}`}
      >
        {renderSurfacePolygon(topSurface, "2,2 38,2 29,11 11,11", getSurfaceLabelPtBr(topSurface))}
        {renderSurfacePolygon(rightSurface, "38,2 38,38 29,29 29,11", getSurfaceLabelPtBr(rightSurface))}
        {renderSurfacePolygon(bottomSurface, "2,38 38,38 29,29 11,29", getSurfaceLabelPtBr(bottomSurface))}
        {renderSurfacePolygon(leftSurface, "2,2 2,38 11,29 11,11", getSurfaceLabelPtBr(leftSurface))}
        {renderSurfacePolygon(centerSurface, "11,11 29,11 29,29 11,29", getSurfaceLabelPtBr(centerSurface))}
      </svg>
    </div>
  );
}

export function OdontogramChart({
  organizationId,
  orgSlug,
  patientId,
  canEdit,
  initialEntries,
  onSaveOverride,
}: {
  organizationId: string;
  orgSlug: string;
  patientId: string;
  canEdit: boolean;
  initialEntries: OdontogramEntryItem[];
  onSaveOverride?: (entry: OdontogramEntryItem) => void;
}) {
  const [dentition, setDentition] = useState<DentitionType>("permanent");
  const [entries, setEntries] = useState<OdontogramEntryItem[]>(initialEntries);
  const [selected, setSelected] = useState<{
    toothFdi: number;
    surface: ToothSurface;
  } | null>(null);
  const [condition, setCondition] = useState<OdontogramCondition>("caries");
  const [status, setStatus] = useState<OdontogramStatus>("existing");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  const stateMap = useMemo(() => buildOdontogramState(entries), [entries]);
  const quadrants =
    dentition === "permanent" ? PERMANENT_QUADRANTS : DECIDUOUS_QUADRANTS;

  const handleOpenSurface = (toothFdi: number, surface: ToothSurface) => {
    setSelected({ toothFdi, surface });
    setNotes("");
  };

  const handleSave = () => {
    if (!selected) return;

    const newEntry: OdontogramEntryItem = {
      id: `temp-${Date.now()}`,
      toothFdi: selected.toothFdi,
      dentition,
      surface: selected.surface,
      condition,
      status,
      notes: notes.trim() || null,
      recordedAt: new Date().toISOString(),
    };

    if (onSaveOverride) {
      setEntries((prev) => [newEntry, ...prev]);
      onSaveOverride(newEntry);
      setSelected(null);
      return;
    }

    startTransition(async () => {
      const result = await recordOdontogramEntryAction({
        organizationId,
        orgSlug,
        patientId,
        toothFdi: selected.toothFdi,
        dentition,
        surface: selected.surface,
        condition,
        status,
        notes,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      setEntries((prev) => [newEntry, ...prev]);
      toast.success(result.success ?? "Registro salvo no odontograma.");
      setSelected(null);
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Odontograma Interativo (FDI)</CardTitle>
            <CardDescription>
              Selecione um dente ou face (V, L/P, M, D, O/I) para registrar
              achados clínicos ou planejamento.
            </CardDescription>
          </div>
          <div
            role="group"
            aria-label="Tipo de dentição"
            className="inline-flex rounded-lg border bg-muted p-1"
          >
            <button
              type="button"
              onClick={() => setDentition("permanent")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                dentition === "permanent"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Permanente (11–48)
            </button>
            <button
              type="button"
              onClick={() => setDentition("deciduous")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                dentition === "deciduous"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Decídua (51–85)
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 overflow-x-auto">
          {/* Upper Arch */}
          <div className="space-y-2">
            <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Arcada Superior
            </p>
            <div className="flex min-w-max items-center justify-center gap-3">
              <div className="flex gap-1.5 border-r pr-3">
                {quadrants.upperRight.map((tooth) => (
                  <ToothDiagram
                    key={tooth}
                    toothFdi={tooth}
                    surfaces={stateMap[tooth] ?? {}}
                    onSelectSurface={handleOpenSurface}
                    disabled={!canEdit}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                {quadrants.upperLeft.map((tooth) => (
                  <ToothDiagram
                    key={tooth}
                    toothFdi={tooth}
                    surfaces={stateMap[tooth] ?? {}}
                    onSelectSurface={handleOpenSurface}
                    disabled={!canEdit}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Lower Arch */}
          <div className="space-y-2 border-t pt-4">
            <div className="flex min-w-max items-center justify-center gap-3">
              <div className="flex gap-1.5 border-r pr-3">
                {quadrants.lowerRight.map((tooth) => (
                  <ToothDiagram
                    key={tooth}
                    toothFdi={tooth}
                    surfaces={stateMap[tooth] ?? {}}
                    onSelectSurface={handleOpenSurface}
                    disabled={!canEdit}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                {quadrants.lowerLeft.map((tooth) => (
                  <ToothDiagram
                    key={tooth}
                    toothFdi={tooth}
                    surfaces={stateMap[tooth] ?? {}}
                    onSelectSurface={handleOpenSurface}
                    disabled={!canEdit}
                  />
                ))}
              </div>
            </div>
            <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Arcada Inferior
            </p>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-2 border-t pt-4">
            {ODONTOGRAM_CONDITIONS.map((item) => (
              <span
                key={item.value}
                className={cn(
                  "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium",
                  item.badgeClass,
                )}
              >
                <span className="font-mono">{item.shortCode}</span>
                {item.label}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Histórico do Odontograma</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum registro no odontograma até o momento.
            </p>
          ) : (
            <ul className="space-y-2">
              {entries.map((entry) => {
                const meta = getConditionMeta(entry.condition);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono">
                        Dente {entry.toothFdi}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {getSurfaceLabelPtBr(entry.surface)}
                      </span>
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-xs font-medium",
                          meta.badgeClass,
                        )}
                      >
                        {meta.label}
                      </span>
                      <Badge variant="secondary" className="text-[11px]">
                        {ODONTOGRAM_STATUS_LABELS_PT_BR[entry.status]}
                      </Badge>
                      {entry.notes ? (
                        <span className="text-xs text-muted-foreground">
                          — {entry.notes}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(entry.recordedAt).toLocaleString("pt-BR")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Surface edit modal */}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Registrar achado — Dente {selected?.toothFdi}
            </DialogTitle>
            <DialogDescription>
              Face selecionada:{" "}
              {selected ? getSurfaceLabelPtBr(selected.surface) : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="odo-surface">Face</Label>
              <select
                id="odo-surface"
                value={selected?.surface ?? "whole"}
                onChange={(e) =>
                  selected &&
                  setSelected({
                    ...selected,
                    surface: e.target.value as ToothSurface,
                  })
                }
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              >
                {TOOTH_SURFACES.map((surface) => (
                  <option key={surface} value={surface}>
                    {getSurfaceLabelPtBr(surface)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="odo-condition">Condição clínica</Label>
              <select
                id="odo-condition"
                value={condition}
                onChange={(e) =>
                  setCondition(e.target.value as OdontogramCondition)
                }
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              >
                {ODONTOGRAM_CONDITIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="odo-status">Situação</Label>
              <select
                id="odo-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OdontogramStatus)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
              >
                <option value="existing">Existente</option>
                <option value="planned">Planejado</option>
                <option value="completed">Concluído</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="odo-notes">Observações clínicas</Label>
              <Textarea
                id="odo-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalhes clínicos adicionais..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar registro"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
