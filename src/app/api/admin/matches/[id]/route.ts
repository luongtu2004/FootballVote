import { NextResponse } from 'next/server';
import { getMatchById, updateMatch, deleteMatch, getParticipants, calculateCosts } from '@/lib/store';
import type { ApiResponse, MatchWithParticipants } from '@/lib/types';


// GET /api/admin/matches/[id]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const match = await getMatchById(id);
    if (!match) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Match not found' },
        { status: 404 }
      );
    }
    const participants = await getParticipants(id);
    const { totalCost, costPerPerson } = calculateCosts(match, participants.length);
    const data: MatchWithParticipants = { ...match, participants, totalCost, costPerPerson };
    return NextResponse.json<ApiResponse<MatchWithParticipants>>({ success: true, data });
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to fetch match' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/matches/[id]
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await updateMatch(id, body);
    if (!updated) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Match not found' },
        { status: 404 }
      );
    }
    // Return full MatchWithParticipants so AdminDashboard state stays consistent
    const participants = await getParticipants(id);
    const { totalCost, costPerPerson } = calculateCosts(updated, participants.length);
    const data: MatchWithParticipants = { ...updated, participants, totalCost, costPerPerson };
    return NextResponse.json<ApiResponse<MatchWithParticipants>>({ success: true, data });
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to update match' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/matches/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await deleteMatch(id);
    if (!deleted) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Match not found' },
        { status: 404 }
      );
    }
    return NextResponse.json<ApiResponse<null>>({ success: true, message: 'Match deleted' });
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete match' },
      { status: 500 }
    );
  }
}
