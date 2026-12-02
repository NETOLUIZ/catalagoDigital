export default function StoreNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-2xl font-semibold text-foreground">Loja não encontrada</h1>
      <p className="max-w-sm text-muted-foreground">
        Esse link não existe ou a loja está desativada no momento.
      </p>
    </main>
  );
}
