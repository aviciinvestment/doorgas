import { DeliveryPersonnelForm } from "@/components/admin/DeliveryPersonnelForm";
import { TogglePersonnelButton } from "@/components/admin/TogglePersonnelButton";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { prisma } from "@/lib/db";

export default async function AdminDeliveryPersonnelPage() {
  const personnel = await prisma.deliveryPersonnel.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      active: true,
      vehicleType: true,
      plateNumber: true,
      user: { select: { name: true, email: true, phone: true } },
      _count: { select: { deliveries: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Delivery operations
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">
          Delivery personnel
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Add authorised personnel and control who can handle deliveries.
        </p>
      </div>

      <DeliveryPersonnelForm />

      <Card title="Existing personnel" description={`${personnel.length} registered`} bodyClassName="p-0">
        {personnel.length === 0 ? (
          <div className="px-5 py-6 sm:px-6">
            <EmptyState
              title="No delivery personnel yet"
              description="Add an existing DELIVERY account or create a new one using the form above."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-surface-sunken/70 text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Person</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Contact</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Vehicle</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Deliveries</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Status</th>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/70">
                {personnel.map((person) => (
                  <tr key={person.id} className="align-top">
                    <td className="px-5 py-4 sm:px-6">
                      <p className="font-semibold text-ink-900">
                        {person.user.name ?? "Unnamed personnel"}
                      </p>
                      <p className="mt-1 text-xs text-ink-500">{person.user.email}</p>
                    </td>
                    <td className="px-5 py-4 sm:px-6">{person.user.phone ?? "Not provided"}</td>
                    <td className="px-5 py-4 sm:px-6">
                      <p>{person.vehicleType ?? "Not set"}</p>
                      {person.plateNumber ? (
                        <p className="mt-1 text-xs text-ink-500">{person.plateNumber}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 sm:px-6">{person._count.deliveries}</td>
                    <td className="px-5 py-4 sm:px-6">
                      <StatusBadge status={person.active ? "Active" : "Inactive"} />
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <TogglePersonnelButton
                        personnelId={person.id}
                        active={person.active}
                        name={person.user.name ?? person.user.email}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
