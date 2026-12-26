import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SignupForm } from "@/modules/auth/components/signup-form";
import { ThemeToggle } from "@/shared/components/theme-toggle";

export default function SignupPage() {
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

      <main className="flex flex-1 items-center justify-center p-4 py-8">
        <SignupForm />
      </main>
    </div>
  );
}
