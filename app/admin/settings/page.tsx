import { requireRole } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site-settings";
import { Card } from "@/components/ui/Card";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";

export default async function AdminSettingsPage() {
  await requireRole("ADMIN");
  const settings = await getSiteSettings();
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Site content</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-950">Settings &amp; CMS</h1>
        <p className="mt-2 text-sm text-ink-600">Edit footer contact info, dispatch email, and homepage messaging shown to users.</p>
      </header>
      <Card title="Public site settings" description="Changes apply across the site after save.">
        <SiteSettingsForm settings={settings} />
      </Card>
    </div>
  );
}
