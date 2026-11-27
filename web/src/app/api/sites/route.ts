import { NextResponse } from 'next/server';
import { SITE_LAYOUT_PRESETS } from '../../../types/siteLayout';

export async function GET() {
  const catalog = Object.values(SITE_LAYOUT_PRESETS).map((preset) => ({
    id: preset.id,
    name: preset.name,
    badge: preset.badge,
    description: preset.description,
    buildingCount: preset.buildings.length
  }));

  return NextResponse.json({
    sites: catalog,
    timestamp: new Date().toISOString()
  });
}
