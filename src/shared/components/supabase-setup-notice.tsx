import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

export function SupabaseSetupNotice() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <AlertTriangle className="size-5 text-warning" />
            Supabase não configurado neste ambiente
          </CardTitle>
          <CardDescription>
            A aplicação está pronta para produção, mas precisa das variáveis de
            conexão do Supabase para autenticar usuários e acessar dados
            multi-tenant.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="warning">
            <AlertTriangle className="size-4" />
            <AlertTitle>Passos rápidos para ativação local</AlertTitle>
            <AlertDescription className="mt-2 space-y-1 text-xs">
              <p>
                1. Copie <code>.env.example</code> para{" "}
                <code>.env.local</code>.
              </p>
              <p>
                2. Preencha <code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
                <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.
              </p>
              <p>
                3. Aplique as migrations em <code>supabase/migrations/</code>.
              </p>
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/">Voltar para início</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Ir para login</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
