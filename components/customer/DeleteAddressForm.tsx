import { deleteAddressAction } from "@/app/actions/customer";
import { Button } from "@/components/ui/Button";

export function DeleteAddressForm({ id }: { id: string }) {
  async function submit(formData: FormData) {
    "use server";
    await deleteAddressAction(formData);
  }

  return (
    <form action={submit}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="danger" size="sm">
        Delete
      </Button>
    </form>
  );
}
