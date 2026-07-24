import { NextResponse } from 'next/server';
import { getAllMatches, createMatch, getParticipants, calculateCosts } from '@/lib/store';
import type { ApiResponse, Match, MatchWithParticipants } from '@/lib/types';

// GET /api/admin/matches - List all matches
export async function GET() {
  try {
    const matches = await getAllMatches();
    const data: MatchWithParticipants[] = await Promise.all(
      matches.map(async (match) => {
        const participants = await getParticipants(match.id);
        const { totalCost, costPerPerson } = calculateCosts(match, participants.length);
        return { ...match, participants, totalCost, costPerPerson };
      })
    );
    return NextResponse.json<ApiResponse<MatchWithParticipants[]>>({ success: true, data });
  } catch (error) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to fetch matches' },
      { status: 500 }
    );
  }
}

// POST /api/admin/matches - Create a new match
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { name, datetime, location, costs, payment, branding, language, status } = body;

    if (!name || !datetime || !location) {
      return NextResponse.json<ApiResponse<null>>(
        { success: false, error: 'Name, datetime, and location are required' },
        { status: 400 }
      );
    }

    const match = await createMatch({
      name,
      datetime,
      location,
      costs: {
        fieldCost: Number(costs?.fieldCost) || 0,
        jerseysCost: Number(costs?.jerseysCost) || 0,
        ballCost: Number(costs?.ballCost) || 0,
        otherCosts: Number(costs?.otherCosts) || 0,
      },
      payment: {
        bankName: payment?.bankName || '',
        accountNumber: payment?.accountNumber || '',
        accountHolder: payment?.accountHolder || '',
        bankCode: payment?.bankCode || '',
        customQrImage: payment?.customQrImage || '',
      },
      branding: {
        primaryColor: branding?.primaryColor || '#10b981',
        secondaryColor: branding?.secondaryColor || '#059669',
        logoUrl: branding?.logoUrl || '',
      },
      language: language || 'vi',
      status: status || 'active',
    });

    return NextResponse.json<ApiResponse<Match>>(
      { success: true, data: match, message: 'Match created successfully' },
      { status: 201 }
    );
  } catch {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: 'Failed to create match' },
      { status: 500 }
    );
  }
}
