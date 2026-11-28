import { LoadingBlock } from "@/components/ui/LoadingBlock";

export default function KycLoading() {
  return (
    <main className="min-h-screen bg-surface-sunken px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto w-full max-w-4xl">
        <LoadingBlock />
      </div>
    </main>
  );
}
