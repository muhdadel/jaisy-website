import { listMediaLibrary } from "@/lib/services/media-service";
import { MediaManager } from "@/components/admin/media-manager";

export default async function AdminMediaPage() {
  const library = await listMediaLibrary({ page: 1, pageSize: 48 });
  return <MediaManager initial={library} />;
}
