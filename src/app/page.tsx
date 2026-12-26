import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileLock2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

export default function HomePage() {
  const pillars = [
    {
      icon: Building2,
      title: "Arquitetura Multi-Tenant",
      description:
        "Cada clínica opera com segregação lógica estrita por organization_id e Row Level Security (RLS) no Supabase Postgres, suportando múltiplas unidades.",
    },
    {
      icon: Stethoscope,
      title: "Odontograma Interativo FDI",
      description:
        "Dentição permanente (11–48) e decídua (51–85) com registro por dente e face (M, D, V, L/P, O/I), acessível por teclado e histórico completo.",
    },
    {
      icon: FileLock2,
      title: "Conformidade CFO & LGPD",
      description:
        "Evoluções clínicas imutáveis após fechamento (retificação exclusiva via adendo), CRO/UF obrigatório, consentimento LGPD e trilha de auditoria.",
    },
    {
      icon: ClipboardCheck,
      title: "Anamnese com Alertas Fixos",
      description:
        "Alergias, comorbidades e medicações de risco destacadas permanentemente no cabeçalho clínico do paciente em todas as abas do prontuário.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">
                Elô Odonto
              </span>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                Conectando o cuidado ao crescimento
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Criar clínica</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
              <Sparkles className="size-3.5 text-primary" />
              SaaS B2B para Clínicas Odontológicas Brasileiras
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Elô Odonto
            </h1>
            <p className="mt-3 text-lg font-medium text-primary">
              Conectando o cuidado ao crescimento
            </p>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Centralize a gestão de pacientes, anamnese estruturada,
              odontograma FDI e evoluções clínicas imutáveis em uma plataforma
              moderna, segura e preparada para a transformação digital da sua
              clínica.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/signup">
                  Criar clínica gratuitamente
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/login">Entrar no painel</Link>
              </Button>
            </div>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="border-border/80">
                  <CardHeader>
                    <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Icon className="size-5" />
                    </div>
                    <CardTitle className="text-lg">{pillar.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {pillar.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t bg-card py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row md:px-6">
          <p>Elô Odonto — Conectando o cuidado ao crescimento.</p>
          <p>Security by Design · Privacy by Design · CFO &amp; LGPD</p>
        </div>
      </footer>
    </div>
  );
}
