/** Đầu trang con: một h1 và một câu giới thiệu, chữ trên nền giấy (không pane), như Rex. */
export function PageIntro({ title, description }: { title: string; description?: string }) {
  return (
    <header className="flex min-w-0 flex-col gap-3 px-6 py-10 md:py-16">
      <h1 className="text-4xl font-normal tracking-tight text-balance break-words md:text-5xl">{title}</h1>
      {description && <p className="max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p>}
    </header>
  );
}
