import { Suspense } from "react";
import Link from "next/link";
import { MailCheck, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function InviteCard({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailCheck className="size-5 text-primary" />
          Convite de equipe
        </CardTitle>
        <CardDescription>
          Faça login ou crie sua conta com o e-mail convidado para concluir sua
          entrada na clínica.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        Código de convite recebido:{" "}
        <span className="font-mono text-foreground">
          {token.slice(0, 12)}…
        </span>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button asChild className="flex-1">
          <Link href="/login">Entrar</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link href="/signup">Criar conta</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-4" />
          </span>
          Elô Odonto
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center p-4">
        <Suspense fallback={<Skeleton className="h-56 w-full max-w-md" />}>
          <InviteCard params={params} />
        </Suspense>
      </main>
    </div>
  );
}
