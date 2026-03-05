export default function StorefrontLoading() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <header className="relative w-full">
        <div className="relative h-[35dvh] md:h-[30dvh] w-full animate-pulse bg-bg-secondary" />
        <section className="relative flex flex-col items-center px-4">
          <div className="absolute -top-0 -translate-y-1/2 w-[72px] h-[72px] rounded-full bg-bg-secondary animate-pulse" />
          <div className="mt-12 h-8 w-48 rounded bg-bg-secondary animate-pulse" />
        </section>
      </header>
      <section className="flex flex-col pb-20 items-center max-w-[1145px] mx-auto justify-center mt-10 px-4">
        <div className="mb-6 h-6 w-32 rounded bg-bg-secondary animate-pulse" />
        <div className="grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 items-start gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[7px] border border-border-primary overflow-hidden bg-bg-secondary"
            >
              <div className="aspect-square bg-bg-secondary animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-3/4 rounded bg-bg-secondary animate-pulse" />
                <div className="h-4 w-1/2 rounded bg-bg-secondary animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
