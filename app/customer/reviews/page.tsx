import { requireCustomer } from "@/components/customer/guard";
import { ReviewForm } from "@/components/customer/ReviewForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { prisma } from "@/lib/db";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(date);
}

export default async function CustomerReviewsPage() {
  const user = await requireCustomer();

  const [reviews, eligibleOrders] = await Promise.all([
    prisma.review.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        order: {
          select: {
            reference: true,
            vendor: { select: { vendorProfile: { select: { businessName: true } } } },
          },
        },
      },
    }),
    prisma.order.findMany({
      where: { customerId: user.id, status: "DELIVERED", review: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reference: true,
        vendor: { select: { vendorProfile: { select: { businessName: true } } } },
      },
    }),
  ]);

  const orderOptions = eligibleOrders.map((order) => ({
    id: order.id,
    label: `${order.reference} — ${order.vendor.vendorProfile?.businessName ?? "Gas vendor"}`,
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">
          Your feedback
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">
          Reviews
        </h1>
        <p className="max-w-2xl text-base leading-7 text-ink-600">
          Rate only orders that have been delivered. Your feedback helps other customers choose
          with confidence.
        </p>
      </header>

      <Card title="Review a delivered order" description="Each delivered order can be reviewed once.">
        {eligibleOrders.length > 0 ? (
          <ReviewForm orders={orderOptions} />
        ) : (
          <EmptyState
            title="No delivered orders are waiting for a review"
            description="Once an order is delivered, you will be able to review it here."
          />
        )}
      </Card>

      <section aria-labelledby="your-reviews-heading" className="space-y-4">
        <h2 id="your-reviews-heading" className="text-2xl font-bold tracking-tight text-ink-950">
          Your reviews
        </h2>

        {reviews.length === 0 ? (
          <EmptyState
            title="You have not written any reviews"
            description="Reviews you submit for delivered orders will appear here."
            action={
              <Button href="/customer/orders" variant="secondary" size="sm">
                View orders
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {reviews.map((review) => (
              <li key={review.id}>
                <Card className="h-full" bodyClassName="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink-900">
                        {review.order.vendor.vendorProfile?.businessName ?? "Gas vendor"}
                      </p>
                      <p className="mt-1 font-mono text-xs text-ink-500">
                        {review.order.reference}
                      </p>
                    </div>
                    <Badge tone="brand">{review.rating} / 5</Badge>
                  </div>
                  <p className="text-sm leading-6 text-ink-600">
                    {review.comment?.trim() || "No comment provided."}
                  </p>
                  <p className="text-xs text-ink-500">Reviewed {formatDate(review.createdAt)}</p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
