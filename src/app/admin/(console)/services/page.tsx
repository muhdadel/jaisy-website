import { catalogQueries } from "@/lib/services/catalog-service";
import { ServicesManager } from "@/components/admin/services-manager";

export default async function AdminServicesPage() {
  const services = await catalogQueries.services();
  return <ServicesManager services={services} />;
}
