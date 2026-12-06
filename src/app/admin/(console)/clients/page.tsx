import { catalogQueries } from "@/lib/services/catalog-service";
import { ClientsManager } from "@/components/admin/clients-manager";

export default async function AdminClientsPage() {
  const clients = await catalogQueries.clients();
  return (
    <ClientsManager
      clients={clients.map((client) => ({
        id: client.id,
        name: client.name,
        visible: client.visible,
        logoUrl: client.logoMedia?.url ?? null,
      }))}
    />
  );
}
