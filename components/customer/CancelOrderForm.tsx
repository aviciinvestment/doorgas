import { cancelOrderAction } from "@/app/actions/orders";
import { Button } from "@/components/ui/Button";

export function CancelOrderForm({ reference }: { reference: string }) {
  async function submit(formData: FormData) {
    "use server";
    await cancelOrderAction(formData);
  }

  return (
    <form action={submit}>
      <input type="hidden" name="reference" value={reference} />
      <Button type="submit" variant="danger" size="sm">
        Cancel order
      </Button>
    </form>
  );
}
