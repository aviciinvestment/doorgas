"use client";
import { useActionState } from "react";
import { updateSiteSettingsAction } from "@/app/actions/admin-settings";
import { ActionFeedback } from "@/components/vendor/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult } from "@/lib/http";
import type { SiteSettings } from "@/lib/site-settings";

const initial: ActionResult = { ok: true };

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, formAction, pending] = useActionState(updateSiteSettingsAction, initial);
  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="supportEmail" name="supportEmail" label="Support email" type="email" defaultValue={settings.supportEmail} />
        <Input id="supportPhone" name="supportPhone" label="Support phone" defaultValue={settings.supportPhone} />
        <Input id="supportLocation" name="supportLocation" label="Location / based in" defaultValue={settings.supportLocation} />
        <Input id="supportHours" name="supportHours" label="Support hours" defaultValue={settings.supportHours} />
      </div>
      <Input id="dispatchEmail" name="dispatchEmail" label="Dispatch/rider notification email" type="email" defaultValue={settings.dispatchEmail} helperText="Receives new order and acceptance emails. Saved in admin settings; used for order notifications." />
      <Textarea id="footerTagline" name="footerTagline" label="Footer tagline" rows={3} defaultValue={settings.footerTagline} />
      <Input id="footerNote" name="footerNote" label="Footer note" defaultValue={settings.footerNote} />
      <Input id="heroTitle" name="heroTitle" label="Homepage hero title" defaultValue={settings.heroTitle} />
      <Textarea id="heroSubtitle" name="heroSubtitle" label="Homepage hero subtitle" rows={3} defaultValue={settings.heroSubtitle} />
      <Input id="announcementBar" name="announcementBar" label="Announcement bar (optional)" defaultValue={settings.announcementBar} />
      <ActionFeedback state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
    </form>
  );
}
