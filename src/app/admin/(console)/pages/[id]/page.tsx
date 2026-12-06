import { notFound } from "next/navigation";
import { PageEditor } from "@/components/admin/page-editor";
import { getPageRecord } from "@/lib/services/page-service";

export default async function AdminPageEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const page = await getPageRecord(id);
    return <PageEditor page={page} />;
  } catch {
    notFound();
  }
}
