/**
 * Simple in-memory data store with JSON file persistence.
 * In production, replace with a real database (e.g., PostgreSQL, MongoDB).
 */
import { Match, Participant } from './types';
import { v4 as uuidv4 } from 'uuid';

// In-memory stores (Next.js server-side singletons)
declare global {
  // eslint-disable-next-line no-var
  var __matchStore: Map<string, Match> | undefined;
  // eslint-disable-next-line no-var
  var __participantStore: Map<string, Participant[]> | undefined;
}

function getMatchStore(): Map<string, Match> {
  if (!global.__matchStore) {
    global.__matchStore = new Map();
    // Seed with a demo match
    const demoId = 'demo-match-2025';
    const demoMatch: Match = {
      id: demoId,
      name: '⚽ Giao hữu mùa hè 2025',
      datetime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      location: 'Sân bóng Thống Nhất, TP. Hồ Chí Minh',
      costs: {
        fieldCost: 500000,
        jerseysCost: 200000,
        ballCost: 50000,
        otherCosts: 50000,
      },
      payment: {
        bankName: 'MB Bank',
        accountNumber: '0909090909',
        accountHolder: 'LUONG VAN TU',
        bankCode: 'MB',
      },
      branding: {
        primaryColor: '#10b981',
        secondaryColor: '#059669',
        logoUrl: '',
      },
      language: 'vi',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    global.__matchStore.set(demoId, demoMatch);
  }
  return global.__matchStore;
}

function getParticipantStore(): Map<string, Participant[]> {
  if (!global.__participantStore) {
    global.__participantStore = new Map();
    // Seed demo participants
    global.__participantStore.set('demo-match-2025', [
      { id: uuidv4(), matchId: 'demo-match-2025', name: 'Tus - Số 24', registeredAt: new Date().toISOString() },
      { id: uuidv4(), matchId: 'demo-match-2025', name: 'Nam - Số 10', registeredAt: new Date().toISOString() },
    ]);
  }
  return global.__participantStore;
}

// ── Match Operations ──────────────────────────────────────────

export function getAllMatches(): Match[] {
  return Array.from(getMatchStore().values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getMatchById(id: string): Match | null {
  return getMatchStore().get(id) || null;
}

export function createMatch(data: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>): Match {
  const id = uuidv4();
  const now = new Date().toISOString();
  const match: Match = { ...data, id, createdAt: now, updatedAt: now };
  getMatchStore().set(id, match);
  getParticipantStore().set(id, []);
  return match;
}

export function updateMatch(id: string, data: Partial<Omit<Match, 'id' | 'createdAt'>>): Match | null {
  const existing = getMatchStore().get(id);
  if (!existing) return null;
  const updated: Match = { ...existing, ...data, updatedAt: new Date().toISOString() };
  getMatchStore().set(id, updated);
  return updated;
}

export function deleteMatch(id: string): boolean {
  const store = getMatchStore();
  if (!store.has(id)) return false;
  store.delete(id);
  getParticipantStore().delete(id);
  return true;
}

// ── Participant Operations ────────────────────────────────────

export function getParticipants(matchId: string): Participant[] {
  return getParticipantStore().get(matchId) || [];
}

export function addParticipant(matchId: string, name: string): Participant | null {
  const match = getMatchStore().get(matchId);
  if (!match || match.status === 'closed') return null;

  const participants = getParticipantStore().get(matchId) || [];
  const normalizedName = name.trim().toLowerCase();
  const exists = participants.some((p) => p.name.trim().toLowerCase() === normalizedName);
  if (exists) return null;

  const participant: Participant = {
    id: uuidv4(),
    matchId,
    name: name.trim(),
    registeredAt: new Date().toISOString(),
  };
  participants.push(participant);
  getParticipantStore().set(matchId, participants);
  return participant;
}

export function removeParticipant(matchId: string, participantId: string): boolean {
  const participants = getParticipantStore().get(matchId);
  if (!participants) return false;
  const idx = participants.findIndex((p) => p.id === participantId);
  if (idx === -1) return false;
  participants.splice(idx, 1);
  getParticipantStore().set(matchId, participants);
  return true;
}

export function toggleParticipantPaid(matchId: string, participantId: string): Participant | null {
  const participants = getParticipantStore().get(matchId);
  if (!participants) return null;
  const p = participants.find((p) => p.id === participantId);
  if (!p) return null;
  p.hasPaid = !p.hasPaid;
  getParticipantStore().set(matchId, participants);
  return p;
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
