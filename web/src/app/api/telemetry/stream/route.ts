import { NextRequest } from 'next/server';

/**
 * Enterprise Event-Driven Telemetry Stream (Server-Sent Events)
 * Emits real-time Kafka/MQTT-style logistics events (GPS_PING, GATE_ANPR_SCAN, WIM_AXLE_WEIGHT).
 */
export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const sendEvent = (eventType: string, payload: Record<string, unknown>) => {
        const data = `event: ${eventType}\ndata: ${JSON.stringify({
          ...payload,
          timestamp: new Date().toISOString()
        })}\n\n`;
        controller.enqueue(encoder.encode(data));
      };

      // Initial connection heartbeat
      sendEvent('STREAM_CONNECTED', { status: 'ONLINE', broker: 'kafka-eu-central-01' });

      const interval = setInterval(() => {
        const events = [
          {
            type: 'GATE_ANPR_SCAN',
            payload: { truckId: 'truck-eur-105-city', gateId: 'SEC-GATE-NORTH-01', clearance: 'GRANTED' }
          },
          {
            type: 'WIM_AXLE_WEIGHT',
            payload: { truckId: 'truck-eur-105-city', scaleId: 'WIM-02', grossKg: 23800, compliant: true }
          },
          {
            type: 'COLD_CHAIN_PING',
            payload: { truckId: 'truck-eur-102', cargoTempC: +(3.6 + Math.random() * 0.4).toFixed(1) }
          }
        ];

        const picked = events[Math.floor(Math.random() * events.length)];
        sendEvent(picked.type, picked.payload);
      }, 4000);

      req.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    }
  });
}
