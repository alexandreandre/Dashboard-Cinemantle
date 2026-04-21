type ComingSoonProps = {
  title: string;
  description?: string;
};

export function ComingSoon({
  title,
  description = "Cette section sera branchée sur les données produit dans les prochaines itérations.",
}: ComingSoonProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-8">
      <h1 className="font-display text-3xl tracking-tight text-card-foreground">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
