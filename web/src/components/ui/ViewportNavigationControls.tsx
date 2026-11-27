'use client';

import React from 'react';
import { useFleetStore } from '../../stores/useFleetStore';
import { 
  Plus, 
  Minus, 
  RotateCcw
} from 'lucide-react';

export const ViewportNavigationControls: React.FC = () => {
  const resetCamera = useFleetStore((s) => s.resetCamera);

  const handleZoom = (delta: number) => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      canvas.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: delta,
          bubbles: true,
          cancelable: true
        })
      );
    }
  };

  return (
    <div className="absolute right-4 bottom-4 z-20 pointer-events-auto flex items-center gap-2">
      {/* Precision Zoom & Reset Apple Glass Bar */}
      <div className="glass-panel h-9 px-1.5 flex items-center gap-1 shadow-md">
        <button
          onClick={() => handleZoom(-250)}
          title="Zoom In (or Scroll Wheel Up)"
          className="w-7 h-7 rounded-md hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center opacity-80 hover:opacity-100"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => handleZoom(250)}
          title="Zoom Out (or Scroll Wheel Down)"
          className="w-7 h-7 rounded-md hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center opacity-80 hover:opacity-100"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-white/10 mx-0.5" />

        <button
          onClick={resetCamera}
          title="Reset Camera to Global Hub View"
          className="w-7 h-7 rounded-md hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center opacity-80 hover:opacity-100 text-sky-400"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
