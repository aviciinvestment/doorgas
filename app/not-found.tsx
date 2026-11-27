import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="dg-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <Badge tone="accent">404</Badge>
      <h1 className="mt-6 max-w-2xl font-display text-4xl font-bold tracking-tight text-ink-950 sm:text-5xl">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-ink-600">
        The link may have changed or the page may not exist yet. Head back to the
        homepage to find verified gas businesses and learn how DoorGas works.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href="/" size="lg">
          Back to homepage
        </Button>
        <Button href="/#contact" variant="secondary" size="lg">
          Contact support
        </Button>
      </div>
    </div>
  );
}
