import type { Metadata } from "next";
import { SignupForm } from "@/components/admin/signup-form";

export const metadata: Metadata = { title: "Criar minha loja · Catálogo Virtual" };

export default function CadastroPage() {
  return <SignupForm />;
}
