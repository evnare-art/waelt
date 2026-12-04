import MediaPageClient from './MediaPageClient';
import { getMediaList, MediaUsageFilter } from '@/actions/media';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Médiathèque | Admin',
};

export default async function MediaPage() {
  let initialUsageFilter: MediaUsageFilter = 'products';
  let initialData = await getMediaList(1, 24, '', 'all', 'all', 'products');

  if (initialData.counts.products === 0 && initialData.counts.all > 0) {
    initialUsageFilter = 'all';
    initialData = await getMediaList(1, 24, '', 'all', 'all', 'all');
  }

  return (
    <MediaPageClient
      initialMedia={initialData.items}
      initialTotal={initialData.total}
      initialTotalPages={initialData.totalPages}
      initialUsageFilter={initialUsageFilter}
      initialCounts={initialData.counts}
    />
  );
}
