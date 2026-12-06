"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface ProjectRow {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  status: string;
  featured: boolean;
  order: number;
  services: { serviceId: string }[];
  industries: { industryId: string }[];
}

export function ProjectsManager({
  projects,
  services,
  industries,
}: {
  projects: ProjectRow[];
  services: { id: string; title: string }[];
  industries: { id: string; name: string }[];
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [industryId, setIndustryId] = useState(industries[0]?.id ?? "");

  async function createProject() {
    const body = await adminRequest("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        shortDescription,
        serviceIds: serviceId ? [serviceId] : [],
        industryIds: industryId ? [industryId] : [],
        status: "DRAFT",
      }),
    });
    if (toast.fromApi(body, "Draft project created.")) {
      setName("");
      setShortDescription("");
      router.refresh();
    }
  }

  async function patch(id: string, data: Record<string, unknown>) {
    const body = await adminRequest(`/api/admin/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (toast.fromApi(body, data.status === "PUBLISHED" ? "Project published." : data.status === "DRAFT" ? "Project unpublished." : "Project updated.")) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Projects</h1>
        <p className="mt-2 text-sm text-white/55">
          Open a project to attach images and videos. One record powers Our Work,
          related work, industries, and Latest Work.
        </p>
      </div>
      <div className="grid gap-3 rounded-2xl border border-white/10 p-5 sm:grid-cols-2">
        <input
          placeholder="Project name"
          className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <input
          placeholder="Short description"
          className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
          value={shortDescription}
          onChange={(event) => setShortDescription(event.target.value)}
        />
        <select className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
          {services.map((service) => (
            <option key={service.id} value={service.id}>{service.title}</option>
          ))}
        </select>
        <select className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={industryId} onChange={(event) => setIndustryId(event.target.value)}>
          {industries.map((industry) => (
            <option key={industry.id} value={industry.id}>{industry.name}</option>
          ))}
        </select>
        <button type="button" onClick={() => void createProject()} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950 sm:col-span-2">
          Save as draft
        </button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="min-w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Featured</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id} className="border-t border-white/10">
                <td className="px-4 py-3">
                  <div className="font-medium">{project.name}</div>
                  <div className="text-xs text-white/45">{project.slug}</div>
                </td>
                <td className="px-4 py-3">{project.status}</td>
                <td className="px-4 py-3">{project.featured ? "Yes" : "No"}</td>
                <td className="space-x-3 px-4 py-3 text-right">
                  <Link href={`/admin/projects/${project.id}`} className="text-brand-pink hover:text-white">
                    Media & details
                  </Link>
                  <button
                    type="button"
                    className="text-white/60 hover:text-white"
                    onClick={() => void patch(project.id, {
                      status: project.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                    })}
                  >
                    {project.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                  </button>
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Delete this project?"
                    onConfirm={async () => {
                      const body = await adminRequest(`/api/admin/projects/${project.id}`, { method: "DELETE" });
                      if (toast.fromApi(body, "Project deleted.")) router.refresh();
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
