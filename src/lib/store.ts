import { PrismaClient } from '@prisma/client';
import { Match, Participant } from './types';

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

function mapToMatch(p: any): Match {
  return {
    id: p.id,
    name: p.name,
    datetime: p.datetime.toISOString(),
    location: p.location,
    costs: { fieldCost: p.fieldCost, jerseysCost: p.jerseysCost, ballCost: p.ballCost, otherCosts: p.otherCosts },
    payment: { bankName: p.bankName, accountNumber: p.accountNumber, accountHolder: p.accountHolder, bankCode: p.bankCode, customQrImage: p.customQrImage || undefined },
    branding: { primaryColor: p.primaryColor, secondaryColor: p.secondaryColor, logoUrl: p.logoUrl },
    language: p.language,
    status: p.status as 'active' | 'closed',
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function mapToParticipant(p: any): Participant {
  return {
    id: p.id,
    matchId: p.matchId,
    name: p.name,
    registeredAt: p.registeredAt.toISOString(),
    hasPaid: p.hasPaid,
  };
}

// ── Match Operations ──────────────────────────────────────────

export async function getAllMatches(): Promise<Match[]> {
  const matches = await prisma.match.findMany({ orderBy: { createdAt: 'desc' } });
  return matches.map(mapToMatch);
}

export async function getMatchById(id: string): Promise<Match | null> {
  const match = await prisma.match.findUnique({ where: { id } });
  return match ? mapToMatch(match) : null;
}

export async function createMatch(data: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>): Promise<Match> {
  const match = await prisma.match.create({
    data: {
      name: data.name,
      datetime: new Date(data.datetime),
      location: data.location,
      fieldCost: data.costs.fieldCost,
      jerseysCost: data.costs.jerseysCost,
      ballCost: data.costs.ballCost,
      otherCosts: data.costs.otherCosts,
      bankName: data.payment.bankName,
      accountNumber: data.payment.accountNumber,
      accountHolder: data.payment.accountHolder,
      bankCode: data.payment.bankCode,
      customQrImage: data.payment.customQrImage,
      primaryColor: data.branding.primaryColor,
      secondaryColor: data.branding.secondaryColor,
      logoUrl: data.branding.logoUrl || '',
      language: data.language,
      status: data.status,
    }
  });
  return mapToMatch(match);
}

export async function updateMatch(id: string, data: Partial<Omit<Match, 'id' | 'createdAt'>>): Promise<Match | null> {
  const existing = await prisma.match.findUnique({ where: { id } });
  if (!existing) return null;

  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.datetime !== undefined) updateData.datetime = new Date(data.datetime);
  if (data.location !== undefined) updateData.location = data.location;
  if (data.costs) {
    updateData.fieldCost = data.costs.fieldCost;
    updateData.jerseysCost = data.costs.jerseysCost;
    updateData.ballCost = data.costs.ballCost;
    updateData.otherCosts = data.costs.otherCosts;
  }
  if (data.payment) {
    updateData.bankName = data.payment.bankName;
    updateData.accountNumber = data.payment.accountNumber;
    updateData.accountHolder = data.payment.accountHolder;
    updateData.bankCode = data.payment.bankCode;
    updateData.customQrImage = data.payment.customQrImage;
  }
  if (data.branding) {
    updateData.primaryColor = data.branding.primaryColor;
    updateData.secondaryColor = data.branding.secondaryColor;
    updateData.logoUrl = data.branding.logoUrl;
  }
  if (data.language !== undefined) updateData.language = data.language;
  if (data.status !== undefined) updateData.status = data.status;

  const updated = await prisma.match.update({
    where: { id },
    data: updateData
  });
  return mapToMatch(updated);
}

export async function deleteMatch(id: string): Promise<boolean> {
  try {
    await prisma.match.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

// ── Participant Operations ────────────────────────────────────

export async function getParticipants(matchId: string): Promise<Participant[]> {
  const parts = await prisma.participant.findMany({
    where: { matchId },
    orderBy: { registeredAt: 'asc' }
  });
  return parts.map(mapToParticipant);
}

export async function addParticipant(matchId: string, name: string): Promise<Participant | null> {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match || match.status === 'closed') return null;

  const normalizedName = name.trim().toLowerCase();
  const exists = await prisma.participant.findFirst({
    where: { matchId, name: { equals: normalizedName, mode: 'insensitive' } }
  });
  if (exists) return null;

  try {
    const p = await prisma.participant.create({
      data: { matchId, name: name.trim() }
    });
    return mapToParticipant(p);
  } catch {
    return null;
  }
}

export async function bulkAddParticipants(
  matchId: string,
  names: string[]
): Promise<{ added: Participant[]; skipped: string[]; failed: string[] }> {
  const added: Participant[] = [];
  const skipped: string[] = [];
  const failed: string[] = [];

  // Get existing participants once to avoid N+1 queries
  const existing = await prisma.participant.findMany({
    where: { matchId },
    select: { name: true },
  });
  const existingNames = new Set(existing.map(p => p.name.toLowerCase()));

  for (const rawName of names) {
    const name = rawName.trim();
    if (!name) continue;

    if (existingNames.has(name.toLowerCase())) {
      skipped.push(name);
      continue;
    }

    try {
      const p = await prisma.participant.create({
        data: { matchId, name },
      });
      added.push(mapToParticipant(p));
      existingNames.add(name.toLowerCase()); // prevent dups within same batch
    } catch {
      failed.push(name);
    }
  }

  return { added, skipped, failed };
}

export async function removeParticipant(matchId: string, participantId: string): Promise<boolean> {
  try {
    await prisma.participant.delete({ where: { id: participantId, matchId } });
    return true;
  } catch {
    return false;
  }
}

export async function toggleParticipantPaid(matchId: string, participantId: string): Promise<Participant | null> {
  const p = await prisma.participant.findUnique({ where: { id: participantId, matchId } });
  if (!p) return null;
  const updated = await prisma.participant.update({
    where: { id: participantId },
    data: { hasPaid: !p.hasPaid }
  });
  return mapToParticipant(updated);
}

// ── Cost Calculations ─────────────────────────────────────────

export function calculateCosts(match: Match, participantCount: number) {
  const totalCost =
    match.costs.fieldCost +
    match.costs.jerseysCost +
    match.costs.ballCost +
    match.costs.otherCosts;
  const costPerPerson = participantCount > 0 ? Math.ceil(totalCost / participantCount) : totalCost;
  return { totalCost, costPerPerson };
}
