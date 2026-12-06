import { listNavRecords } from "@/lib/services/nav-service";
import { catalogQueries } from "@/lib/services/catalog-service";
import { NavigationManager } from "@/components/admin/navigation-manager";

export default async function AdminNavigationPage() {
  const [items, links] = await Promise.all([
    listNavRecords(),
    catalogQueries.platformLinks(),
  ]);
  return <NavigationManager items={items} platformLinks={links} />;
}
