'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useFleetStore } from '../stores/useFleetStore';
import { TopNavigation } from '../components/ui/TopNavigation';
import { InspectorPanel } from '../components/ui/InspectorPanel';
import { FleetTabDrawer } from '../components/ui/FleetTabDrawer';
import { ViewportNavigationControls } from '../components/ui/ViewportNavigationControls';
import { FreightDispatcherModal } from '../components/ui/FreightDispatcherModal';
import { EnterpriseOperationsHUD } from '../components/ui/EnterpriseOperationsHUD';
import { SiteOnboardingWizard } from '../components/ui/SiteOnboardingWizard';
import { PackageTrackerDrawer } from '../components/ui/PackageTrackerDrawer';

// Dynamically import the 3D viewport with SSR disabled to guarantee flawless Three.js WebGL initialization
const TransportViewport3D = dynamic(
  () => import('../components/viewport3d/TransportViewport3D').then((mod) => mod.TransportViewport3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#090d16] text-slate-400">
        <div className="w-12 h-12 border-2 border-sky-500/20 border-t-sky-400 rounded-full animate-spin mb-4" />
        <span className="text-xs font-medium tracking-wide text-slate-400">
          Loading Terminal...
        </span>
      </div>
    )
  }
);

export default function Home() {
  const connectTelemetryStream = useFleetStore((s) => s.connectTelemetryStream);
  const disconnectTelemetryStream = useFleetStore((s) => s.disconnectTelemetryStream);
  const fetchRealWorldSurroundings = useFleetStore((s) => s.fetchRealWorldSurroundings);
  const isSiteBuilderOpen = useFleetStore((s) => s.isSiteBuilderOpen);
  const setSiteBuilderOpen = useFleetStore((s) => s.setSiteBuilderOpen);

  useEffect(() => {
    connectTelemetryStream();
    void fetchRealWorldSurroundings(50.0242, 8.5565);
    return () => disconnectTelemetryStream();
  }, [connectTelemetryStream, disconnectTelemetryStream, fetchRealWorldSurroundings]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090d16]">
      {/* 3D WebGL Canvas Layer */}
      <div className="absolute inset-0 z-0">
        <TransportViewport3D />
      </div>

      {/* Apple Glass UI Overlay Layer */}
      <TopNavigation />
      <FleetTabDrawer />
      <PackageTrackerDrawer />
      <InspectorPanel />
      <ViewportNavigationControls />
      <EnterpriseOperationsHUD />
      <FreightDispatcherModal />
      <SiteOnboardingWizard
        isOpen={isSiteBuilderOpen}
        onClose={() => setSiteBuilderOpen(false)}
      />
    </main>
  );
}
