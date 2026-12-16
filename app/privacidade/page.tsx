import type { Metadata } from "next";
import Link from "next/link";
import { ThemeScope } from "@/components/theme-scope";

export const metadata: Metadata = {
  title: "Política de Privacidade — Catálogo Virtual Korentech",
  description: "Quais dados o Catálogo Virtual coleta, para que usa e como pedir a exclusão.",
};

const SECTIONS = [
  {
    title: "Quais dados coletamos",
    text: [
      "De quem cria uma loja: nome da loja, WhatsApp, e-mail e senha (guardada apenas em formato cifrado, que não permite ler a senha original).",
      "Ao entrar com o Google: recebemos o seu e-mail e o identificador da sua conta Google. Não recebemos sua senha do Google nem acessamos seus e-mails, arquivos ou contatos.",
      "Da loja: os produtos, fotos, banners, informações que você cadastrar e as cobranças do plano.",
      "De quem visita uma vitrine: a sacola fica salva no próprio navegador e o pedido é enviado pelo WhatsApp da loja. Não guardamos o pedido em nossos servidores.",
    ],
  },
  {
    title: "Para que usamos",
    text: [
      "Para criar a conta, permitir o acesso ao painel, exibir a vitrine, cobrar a mensalidade e proteger o serviço contra abusos.",
      "Os dados recebidos do Google são usados somente para identificar você no login e no cadastro.",
    ],
  },
  {
    title: "Compartilhamento",
    text: [
      "Não vendemos seus dados nem os usamos para publicidade. Eles ficam em servidor de hospedagem contratado para operar o serviço e só são entregues a terceiros quando a lei exigir.",
      "As informações que você coloca na vitrine, como nome da loja, WhatsApp, endereço e produtos, são públicas.",
    ],
  },
  {
    title: "Armazenamento no navegador",
    text: ["Usamos o armazenamento local do navegador para manter o seu login e a sacola de compras."],
  },
  {
    title: "Seus direitos",
    text: [
      "Conforme a Lei Geral de Proteção de Dados (LGPD), você pode pedir para acessar, corrigir ou excluir os seus dados. Também pode remover o acesso do app nas configurações da sua conta Google.",
    ],
  },
];

export default function PrivacyPage() {
  const whatsapp = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.replace(/\D/g, "");

  return (
    <ThemeScope theme="URBAN" className="min-h-screen">
      <main className="mx-auto w-full max-w-3xl px-5 py-12">
        <p className="font-urban-mono text-xs uppercase tracking-[0.2em] text-terracota">Korentech</p>
        <h1 className="mt-1 font-urban-display text-3xl uppercase text-espresso">Política de Privacidade</h1>
        <p className="mt-2 text-sm text-store-muted">Catálogo Virtual Korentech · atualizada em 16/12/2026</p>
        {SECTIONS.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="font-urban-display text-lg uppercase text-espresso">{section.title}</h2>
            {section.text.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-charcoal">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <section className="mt-8">
          <h2 className="font-urban-display text-lg uppercase text-espresso">Contato</h2>
          <p className="mt-3 text-charcoal">
            Responsável: Korentech. Fale conosco pelo{" "}
            {whatsapp ? (
              <a href={`https://wa.me/${whatsapp}`} className="underline underline-offset-4">
                WhatsApp
              </a>
            ) : (
              <a href="https://instagram.com/korentech_dev" className="underline underline-offset-4">
                Instagram @korentech_dev
              </a>
            )}
            .
          </p>
        </section>
        <Link href="/" className="mt-10 inline-flex min-h-11 items-center underline underline-offset-4">
          Voltar ao início
        </Link>
      </main>
    </ThemeScope>
  );
}
