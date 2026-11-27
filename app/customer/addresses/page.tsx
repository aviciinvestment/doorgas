import { AddressForm } from "@/components/customer/AddressForm";
import { DeleteAddressForm } from "@/components/customer/DeleteAddressForm";
import { requireCustomer } from "@/components/customer/guard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { prisma } from "@/lib/db";

export default async function CustomerAddressesPage() {
  const user = await requireCustomer();

  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: { id: true, label: true, line1: true, city: true, state: true },
  });

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Delivery details
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
          Addresses
        </h1>
        <p className="max-w-2xl text-base leading-7 text-ink-600">
          Save the locations where gas should be delivered. You will choose one when placing an
          order.
        </p>
      </header>

      <Card title="Add a new address">
        <AddressForm />
      </Card>

      <section aria-labelledby="saved-addresses-heading" className="space-y-4">
        <h2 id="saved-addresses-heading" className="text-2xl font-bold tracking-tight text-ink-950">
          Saved addresses
        </h2>

        {addresses.length === 0 ? (
          <EmptyState
            title="No saved addresses"
            description="Add an address above so you can place an order without retyping it."
          />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {addresses.map((address) => (
              <li key={address.id}>
                <Card className="h-full" bodyClassName="space-y-5">
                  <div>
                    <p className="font-semibold text-ink-900">
                      {address.label?.trim() || "Delivery address"}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-ink-600">
                      {address.line1}, {address.city}, {address.state}
                    </p>
                  </div>
                  <div className="border-t border-surface-border pt-5">
                    <AddressForm address={address} />
                  </div>
                  <div className="border-t border-surface-border pt-5">
                    <DeleteAddressForm id={address.id} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
