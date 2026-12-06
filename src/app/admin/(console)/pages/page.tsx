import Link from "next/link";
import { listPageRecords } from "@/lib/services/page-service";

export default async function AdminPagesPage() {
  const pages = await listPageRecords();

  return (
    <div>
      <h1 className="text-3xl font-semibold">Pages</h1>
      <p className="mt-2 text-sm text-white/55">
        Edit section copy, SEO, visibility, and publish drafts.
      </p>
      <ul className="mt-8 space-y-4">
        {pages.map((page) => (
          <li key={page.id} className="rounded-2xl border border-white/10 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-medium">{page.title}</h2>
                <p className="text-sm text-white/45">
                  /{page.slug} · {page.status}
                </p>
              </div>
              <Link
                href={`/admin/pages/${page.id}`}
                className="rounded-full border border-white/15 px-4 py-1.5 text-sm"
              >
                Edit
              </Link>
            </div>
            <ol className="mt-4 space-y-1 text-sm text-white/70">
              {page.sections.map((section) => (
                <li key={section.id}>
                  {section.order}. {section.label}
                  {section.visible ? "" : " (hidden)"}
                  {section.draftPayload ? " · unpublished draft" : ""}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </div>
  );
}
