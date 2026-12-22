import type { Metadata } from 'next';
import { getSiteSettings } from '@/lib/data';
import { MediaPanel } from '@/components/admin/media-panel';

export const metadata: Metadata = { title: 'Media' };

export default async function AdminMediaPage() {
  const { settings } = await getSiteSettings();
  return (
    <MediaPanel
      heroPath={settings.hero_image_path}
      logoPath={settings.logo_path}
      artistPath={settings.artist_image_path}
      artistPosition={settings.artist_image_position}
      artistZoom={settings.artist_image_zoom}
    />
  );
}
