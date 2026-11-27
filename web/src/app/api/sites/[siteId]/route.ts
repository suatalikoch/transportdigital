import { NextRequest, NextResponse } from 'next/server';
import { SITE_LAYOUT_PRESETS } from '../../../../types/siteLayout';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ siteId: string }> }
) {
  const { siteId } = await context.params;
  const manifest = SITE_LAYOUT_PRESETS[siteId];

  if (!manifest) {
    return NextResponse.json(
      { error: `Site manifest '${siteId}' not found` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    manifest,
    timestamp: new Date().toISOString()
  });
}
