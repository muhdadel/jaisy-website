import { notFound } from "next/navigation";
import { findClientById } from "@/lib/repositories/client-repository";
import { listMediaLibrary } from "@/lib/services/media-service";
import { ClientEditor } from "@/components/admin/client-editor";

export default async function AdminClientEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [client, library] = await Promise.all([
    findClientById(id),
    listMediaLibrary({ page: 1, pageSize: 100, kind: "IMAGE" }),
  ]);

  if (!client) notFound();

  return (
    <ClientEditor
      client={{
        id: client.id,
        name: client.name,
        visible: client.visible,
        logoMediaId: client.logoMediaId,
        logoUrl: client.logoMedia?.url ?? null,
        logoName: client.logoMedia?.originalName ?? null,
      }}
      library={library.items.map((item) => ({
        id: item.id,
        url: item.url,
        originalName: item.originalName,
      }))}
    />
  );
}
