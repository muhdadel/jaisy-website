import type { InquiryInput } from "@/lib/validation/inquiry";
import { env } from "@/lib/env";

export type InquiryStatus = "New" | "In Progress" | "Closed";

export interface InquiryRecord extends Omit<InquiryInput, "website"> {
  id: string;
  status: InquiryStatus;
  createdAt: string;
  notes: string;
  sourceIp: string | null;
  userAgent: string | null;
}

const memoryStore: InquiryRecord[] = [];

const statusToPrisma = {
  New: "NEW",
  "In Progress": "IN_PROGRESS",
  Closed: "CLOSED",
} as const;

const statusFromPrisma = {
  NEW: "New",
  IN_PROGRESS: "In Progress",
  CLOSED: "Closed",
} as const;

export interface CreateInquiryData extends Omit<InquiryInput, "website"> {
  sourceIp: string | null;
  userAgent: string | null;
}

function fromPrismaRow(row: {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  preferredContact: string | null;
  status: keyof typeof statusFromPrisma;
  notes: string;
  createdAt: Date;
  sourceIp: string | null;
  userAgent: string | null;
}): InquiryRecord {
  return {
    id: row.id,
    fullName: row.fullName,
    companyName: row.companyName,
    email: row.email,
    phone: row.phone,
    service: row.service,
    message: row.message,
    preferredContact: (row.preferredContact as InquiryRecord["preferredContact"]) ?? undefined,
    status: statusFromPrisma[row.status],
    createdAt: row.createdAt.toISOString(),
    notes: row.notes,
    sourceIp: row.sourceIp,
    userAgent: row.userAgent,
  };
}

export async function createInquiry(
  data: CreateInquiryData,
): Promise<InquiryRecord> {
  if (!env.cmsEnabled) {
    const record: InquiryRecord = {
      ...data,
      id: crypto.randomUUID(),
      status: "New",
      createdAt: new Date().toISOString(),
      notes: "",
    };
    memoryStore.unshift(record);
    return record;
  }

  const { getPrisma } = await import("@/lib/db/prisma");
  const row = await getPrisma().inquirySubmission.create({
    data: {
      fullName: data.fullName,
      companyName: data.companyName ?? "",
      email: data.email,
      phone: data.phone,
      service: data.service,
      message: data.message,
      preferredContact: data.preferredContact,
      sourceIp: data.sourceIp,
      userAgent: data.userAgent,
    },
  });
  return fromPrismaRow(row);
}

export async function listInquiries(): Promise<InquiryRecord[]> {
  if (!env.cmsEnabled) return [...memoryStore];

  const { getPrisma } = await import("@/lib/db/prisma");
  const rows = await getPrisma().inquirySubmission.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map(fromPrismaRow);
}

export async function countInquiries(): Promise<number> {
  if (!env.cmsEnabled) return memoryStore.length;

  const { getPrisma } = await import("@/lib/db/prisma");
  return getPrisma().inquirySubmission.count();
}

export async function findInquiryById(id: string): Promise<InquiryRecord | null> {
  if (!env.cmsEnabled) {
    return memoryStore.find((item) => item.id === id) ?? null;
  }

  const { getPrisma } = await import("@/lib/db/prisma");
  const row = await getPrisma().inquirySubmission.findUnique({ where: { id } });
  return row ? fromPrismaRow(row) : null;
}

export async function updateInquiry(
  id: string,
  data: { status?: InquiryStatus; notes?: string },
): Promise<InquiryRecord> {
  if (!env.cmsEnabled) {
    const record = memoryStore.find((item) => item.id === id);
    if (!record) throw new Error("Inquiry not found");
    if (data.status) record.status = data.status;
    if (data.notes !== undefined) record.notes = data.notes;
    return record;
  }

  const { getPrisma } = await import("@/lib/db/prisma");
  const row = await getPrisma().inquirySubmission.update({
    where: { id },
    data: {
      ...(data.status ? { status: statusToPrisma[data.status] } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
    },
  });
  return fromPrismaRow(row);
}
