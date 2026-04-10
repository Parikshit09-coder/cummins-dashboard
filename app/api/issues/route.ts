import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('aiops_tracker');
    
    const issues = await db
      .collection('issues')
      .find({})
      .limit(100)
      .toArray();

    return NextResponse.json({ success: true, data: issues });
  } catch (error) {
    console.error('Error fetching issues:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch issues' }, { status: 500 });
  }
}
