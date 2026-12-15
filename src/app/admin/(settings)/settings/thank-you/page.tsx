import { getSettings } from '@/actions/settings';
import ThankYouPageForm from '@/components/admin/settings/ThankYouPageForm';

export const metadata = {
  title: 'Page Thank You | WÄLTI SHOP Admin',
};

export default async function ThankYouSettingsPage() {
  const settings = await getSettings();

  return (
    <div className="max-w-5xl">
      <ThankYouPageForm initialSettings={settings} />
    </div>
  );
}
