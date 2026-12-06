import { catalogQueries } from "@/lib/services/catalog-service";
import { IndustriesManager } from "@/components/admin/industries-manager";

export default async function AdminIndustriesPage() {
  const industries = await catalogQueries.industries();
  return <IndustriesManager industries={industries} />;
}
