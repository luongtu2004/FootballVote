import { NextResponse } from 'next/server';
import { bulkAddParticipants, getParticipants, calculateCosts, getMatchById } from '@/lib/store';
import type { ApiResponse, Participant } from '@/lib/types';

// POST /api/admin/matches/[id]/participants/bulk
// Admin bulk-imports participant names
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: matchId } = await params;
    const body = await request.json();
    const { names } = body as { names: string[] };

    if (!Array.isArray(names) || names.length === 0) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'names array is required' },
        { status: 400 }
      );
    }

    // Filter empty strings and deduplicate within the request
    const cleaned = [...new Set(names.map(n => n.trim()).filter(Boolean))];

    if (cleaned.length === 0) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'No valid names provided' },
        { status: 400 }
      );
    }

    const match = await getMatchById(matchId);
    if (!match) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Match not found' },
        { status: 404 }
      );
    }

    const result = await bulkAddParticipants(matchId, cleaned);

    // Return updated participant list + cost info
    const allParticipants = await getParticipants(matchId);
    const { totalCost, costPerPerson } = calculateCosts(match, allParticipants.length);

    return NextResponse.json<ApiResponse<{
      added: Participant[];
      skipped: string[];
      failed: string[];
      participants: Participant[];
      totalCost: number;
      costPerPerson: number;
    }>>({
      success: true,
      data: {
        ...result,
        participants: allParticipants,
        totalCost,
        costPerPerson,
      },
      message: `Đã thêm ${result.added.length} người, bỏ qua ${result.skipped.length} trùng tên`,
    });
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to bulk import participants' },
      { status: 500 }
    );
  }
}
