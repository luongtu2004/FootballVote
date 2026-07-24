import { NextResponse } from 'next/server';
import { toggleParticipantPaid, removeParticipant } from '@/lib/store';
import type { ApiResponse, Participant } from '@/lib/types';

// PATCH /api/admin/matches/[id]/participants/[participantId] - Toggle paid status
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; participantId: string }> }
) {
  try {
    const { id, participantId } = await params;
    const body = await request.json();
    const { action } = body;

    if (action === 'toggle_paid') {
      const participant = await toggleParticipantPaid(id, participantId);
      if (participant) {
        return NextResponse.json<ApiResponse<Participant>>({ success: true, data: participant });
      }
    }
    
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Invalid action or participant not found' },
      { status: 400 }
    );
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/matches/[id]/participants/[participantId] - Remove participant
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; participantId: string }> }
) {
  try {
    const { id, participantId } = await params;
    const success = await removeParticipant(id, participantId);
    
    if (success) {
      return NextResponse.json<ApiResponse<null>>({ success: true, data: null });
    }
    
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Participant not found' },
      { status: 404 }
    );
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
