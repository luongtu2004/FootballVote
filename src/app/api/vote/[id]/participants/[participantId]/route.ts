import { NextResponse } from 'next/server';
import { prisma } from '@/lib/store';
import type { ApiResponse } from '@/lib/types';

// PATCH /api/vote/[id]/participants/[participantId]
// Public endpoint: participant self-confirms payment
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; participantId: string }> }
) {
  try {
    const { id: matchId, participantId } = await params;
    const body = await request.json();
    const { action } = body;

    if (action !== 'confirm_paid') {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Invalid action' },
        { status: 400 }
      );
    }

    // Verify the participant belongs to this match
    const participant = await prisma.participant.findUnique({
      where: { id: participantId, matchId },
    });

    if (!participant) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Participant not found' },
        { status: 404 }
      );
    }

    // Mark as paid (idempotent – can call again if already paid)
    const updated = await prisma.participant.update({
      where: { id: participantId },
      data: { hasPaid: true },
    });

    return NextResponse.json<ApiResponse<{ hasPaid: boolean }>>({
      success: true,
      data: { hasPaid: updated.hasPaid },
      message: 'Payment confirmed',
    });
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to update payment status' },
      { status: 500 }
    );
  }
}
