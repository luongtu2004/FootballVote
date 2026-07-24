import { NextResponse } from 'next/server';
import { getMatchById, getParticipants, addParticipant, calculateCosts } from '@/lib/store';
import type { ApiResponse, Participant, MatchWithParticipants } from '@/lib/types';

// GET /api/vote/[id] - Public endpoint to get match data + participants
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
      { success: false, error: 'Failed to load match data' },
      { status: 500 }
    );
  }
}

// POST /api/vote/[id] - Public endpoint to register a participant
export async function POST(
  request: Request,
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
    if (match.status === 'closed') {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Match is closed for registration' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Name is required' },
        { status: 400 }
      );
    }

    const participant = await addParticipant(id, name);
    if (!participant) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Name already exists or registration failed' },
        { status: 409 }
      );
    }

    // Return updated match data with new participant
    const participants = await getParticipants(id);
    const { totalCost, costPerPerson } = calculateCosts(match, participants.length);

    return NextResponse.json<ApiResponse<{ participant: Participant; totalCost: number; costPerPerson: number; participantCount: number }>>(
      {
        success: true,
        data: {
          participant,
          totalCost,
          costPerPerson,
          participantCount: participants.length,
        },
        message: 'Registered successfully',
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to register' },
      { status: 500 }
    );
  }
}
