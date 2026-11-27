import { toggleFollowAction } from "@/app/actions/customer";
import { Button } from "@/components/ui/Button";

export interface FollowFormProps {
  vendorId: string;
  following: boolean;
}

export function FollowForm({ vendorId, following }: FollowFormProps) {
  async function submit(formData: FormData) {
    "use server";
    await toggleFollowAction(formData);
  }

  return (
    <form action={submit}>
      <input type="hidden" name="vendorId" value={vendorId} />
      <Button type="submit" variant={following ? "secondary" : "primary"} size="sm">
        {following ? "Following — unfollow" : "Follow vendor"}
      </Button>
    </form>
  );
}
