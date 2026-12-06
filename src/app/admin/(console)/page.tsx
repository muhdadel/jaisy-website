import Link from "next/link";
import { getDashboardOverview } from "@/lib/services/dashboard-service";

export default async function AdminDashboardPage() {
  const data = await getDashboardOverview();

  const cards = [
    { label: "Total projects", value: data.totals.projects },
    { label: "Published", value: data.totals.publishedProjects },
    { label: "Drafts", value: data.totals.draftProjects },
    { label: "Services", value: data.totals.services },
    { label: "Industries", value: data.totals.industries },
    { label: "Media files", value: data.totals.media },
  ];

  return (
    <div>
      <h1 className="text-3xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-sm text-white/55">
        Live counts from the CMS database.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            <p className="text-xs uppercase tracking-wider text-white/45">
              {card.label}
            </p>
            <p className="mt-2 text-3xl font-semibold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/admin/projects" className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
          Add a project
        </Link>
        <Link href="/admin/media" className="rounded-full border border-white/15 px-4 py-2 text-sm">
          Upload media
        </Link>
        <Link href="/admin/pages" className="rounded-full border border-white/15 px-4 py-2 text-sm">
          Edit pages
        </Link>
        <Link href="/admin/latest-work" className="rounded-full border border-white/15 px-4 py-2 text-sm">
          Latest Work
        </Link>
      </div>

      <h2 className="mt-12 text-lg font-medium">Recently updated</h2>
      <ul className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10">
        {data.recentlyUpdated.length === 0 ? (
          <li className="px-4 py-6 text-sm text-white/45">No edits yet.</li>
        ) : (
          data.recentlyUpdated.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>
                {item.pageTitle} · {item.label}
              </span>
              <span className="text-white/40">
                {new Date(item.updatedAt).toLocaleString()}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
