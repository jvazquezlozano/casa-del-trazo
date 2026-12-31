"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ARTWORKS, type Artwork } from "@/data/artworks";

/**
 * Epic Games Unreal Engine 5 (5.5–5.9) Pixel Streaming 2 DataChannel opcodes
 * Standard binary framing matching Epic's PixelStreamingInfrastructure Signaling Server.
 */
const PS_OPCODE = {
  IFrameRequest: 0,
  RequestQualityControl: 1,
  RequestInitialSettings: 7,
  UIInteraction: 50,
  Command: 51,
  KeyDown: 60,
  KeyUp: 61,
  MouseEnter: 70,
  MouseLeave: 71,
  MouseDown: 72,
  MouseUp: 73,
  MouseMove: 74,
  MouseWheel: 75,
  Response: 1,
} as const;

function encodeUTF16Message(opcode: number, payload: string): ArrayBuffer {
  const len = payload.length;
  const buf = new ArrayBuffer(1 + 2 + len * 2);
  const view = new DataView(buf);
  view.setUint8(0, opcode);
  view.setUint16(1, len, true);
  for (let i = 0; i < len; i++) {
    view.setUint16(3 + i * 2, payload.charCodeAt(i), true);
  }
  return buf;
}

function decodeUTF16Response(data: ArrayBuffer): string | null {
  if (data.byteLength < 3) return null;
  const view = new DataView(data);
  if (view.getUint8(0) !== PS_OPCODE.Response) return null;
  const chars: number[] = [];
  for (let offset = 1; offset + 1 < data.byteLength; offset += 2) {
    chars.push(view.getUint16(offset, true));
  }
  return String.fromCharCode(...chars);
}

export type StreamConnectionState =
  | "connecting"
  | "connected"
  | "disconnected"
  | "fallback";

interface PixelStreamingViewerProps {
  signallingUrl: string;
  active: boolean;
  focusArtworkId: string | null;
  enterTrigger: number;
  patioTrigger: number;
  onInspectArtwork: (artwork: Artwork) => void;
  onFocusedChange: (artwork: Artwork | null) => void;
  onRoomChange: (roomLabel: string, isExterior: boolean) => void;
  onStatusChange?: (state: StreamConnectionState) => void;
  onFallbackToWebGL: () => void;
}

export function PixelStreamingViewer({
  signallingUrl,
  active,
  focusArtworkId,
  enterTrigger,
  patioTrigger,
  onInspectArtwork,
  onFocusedChange,
  onRoomChange,
  onStatusChange,
  onFallbackToWebGL,
}: PixelStreamingViewerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const activeRef = useRef(active);

  const [status, setStatus] = useState<StreamConnectionState>("connecting");
  const [needsPlayClick, setNeedsPlayClick] = useState(false);

  const onInspectRef = useRef(onInspectArtwork);
  const onFocusedRef = useRef(onFocusedChange);
  const onRoomRef = useRef(onRoomChange);
  const onStatusRef = useRef(onStatusChange);
  const onFallbackRef = useRef(onFallbackToWebGL);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    onInspectRef.current = onInspectArtwork;
    onFocusedRef.current = onFocusedChange;
    onRoomRef.current = onRoomChange;
    onStatusRef.current = onStatusChange;
    onFallbackRef.current = onFallbackToWebGL;
  }, [
    onInspectArtwork,
    onFocusedChange,
    onRoomChange,
    onStatusChange,
    onFallbackToWebGL,
  ]);

  const emitUIInteraction = useCallback((descriptor: Record<string, unknown>) => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== "open") return;
    dc.send(
      encodeUTF16Message(PS_OPCODE.UIInteraction, JSON.stringify(descriptor))
    );
  }, []);

  // Keep UE5 locked at its native 1920x1080 capture resolution (avoiding odd-height Vulkan
  // swapchain resizes that can stall PixelCapture on split-screen / portrait viewports).
  const requestKeyframe = useCallback(() => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== "open") return;
    dc.send(new Uint8Array([PS_OPCODE.IFrameRequest]).buffer);
  }, []);

  // Forward editorial Next.js triggers into Unreal Engine 5 over WebRTC DataChannel
  useEffect(() => {
    if (enterTrigger > 0) {
      emitUIInteraction({ action: "enter" });
      onRoomRef.current("Recorrido UE5 RTX", false);
      // Smoothly walk forward into the vestibule when clicking "Cruzar el umbral"
      const dc = dcRef.current;
      if (dc && dc.readyState === "open") {
        dc.send(new Uint8Array([PS_OPCODE.KeyDown, 87, 0]).buffer);
        window.setTimeout(() => {
          if (dc.readyState === "open") {
            dc.send(new Uint8Array([PS_OPCODE.KeyUp, 87]).buffer);
          }
        }, 1250);
      }
    }
  }, [enterTrigger, emitUIInteraction]);

  useEffect(() => {
    if (patioTrigger > 0) {
      emitUIInteraction({ action: "patio" });
      onRoomRef.current("El patio exterior", true);
    }
  }, [patioTrigger, emitUIInteraction]);

  useEffect(() => {
    if (focusArtworkId) {
      emitUIInteraction({ action: "focusArtwork", id: focusArtworkId });
    }
  }, [focusArtworkId, emitUIInteraction]);

  useEffect(() => {
    let cancelled = false;
    let connectedOnce = false;

    const updateStatus = (next: StreamConnectionState) => {
      if (cancelled) return;
      setStatus(next);
      onStatusRef.current?.(next);
    };

    updateStatus("connecting");

    // If the GPU signalling server does not respond within 12s, gracefully fall back to local WebGL
    // (unless ?stream= was explicitly forced in the URL).
    const forceStream =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("stream");
    const fallbackTimer = window.setTimeout(() => {
      if (!connectedOnce && !cancelled && !forceStream) {
        updateStatus("fallback");
        onFallbackRef.current();
      }
    }, 12000);

    const markConnected = () => {
      if (cancelled) return;
      connectedOnce = true;
      window.clearTimeout(fallbackTimer);
      updateStatus("connected");
    };

    let ws: WebSocket;
    try {
      ws = new WebSocket(signallingUrl);
    } catch {
      window.clearTimeout(fallbackTimer);
      updateStatus("fallback");
      onFallbackRef.current();
      return;
    }
    wsRef.current = ws;

    const setupPeerConnection = (peerConnectionOptions?: RTCConfiguration) => {
      if (pcRef.current) pcRef.current.close();
      const pc = new RTCPeerConnection(
        peerConnectionOptions ?? {
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        }
      );
      pcRef.current = pc;

      const videoStream = new MediaStream();
      pc.ontrack = (event) => {
        // Pixel Streaming 2 sends video and audio in separate MediaStreams.
        // Only attach the VIDEO track to <video> so an incoming audio track never overwrites srcObject!
        if (event.track.kind !== "video") return;
        const vid = videoRef.current;
        if (!vid) return;
        const stream =
          event.streams && event.streams[0] && event.streams[0].id !== "probator"
            ? event.streams[0]
            : (videoStream.addTrack(event.track), videoStream);
        if (vid.srcObject !== stream) {
          vid.srcObject = stream;
        }
        vid.defaultMuted = true;
        vid.muted = true;
        vid
          .play()
          .then(() => setNeedsPlayClick(false))
          .catch(() => setNeedsPlayClick(true));
        markConnected();
        requestKeyframe();
      };

      pc.onicecandidate = (event) => {
        // Skip empty end-of-candidates notifications (EpicRtc rejects empty candidate strings)
        if (
          event.candidate &&
          event.candidate.candidate &&
          ws.readyState === WebSocket.OPEN
        ) {
          ws.send(
            JSON.stringify({
              type: "iceCandidate",
              candidate: event.candidate,
            })
          );
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed"
        ) {
          markConnected();
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          markConnected();
        } else if (
          pc.connectionState === "failed" ||
          pc.connectionState === "disconnected"
        ) {
          updateStatus("disconnected");
        }
      };

      const bindDataChannel = (dc: RTCDataChannel) => {
        dc.binaryType = "arraybuffer";
        dcRef.current = dc;
        dc.onopen = () => {
          markConnected();
          // Request initial settings, quality control & immediate VP8 keyframe (I-Frame)
          dc.send(new Uint8Array([PS_OPCODE.RequestInitialSettings]).buffer);
          dc.send(new Uint8Array([PS_OPCODE.RequestQualityControl]).buffer);
          dc.send(new Uint8Array([PS_OPCODE.IFrameRequest]).buffer);
          window.setTimeout(() => {
            if (dc.readyState === "open") {
              dc.send(new Uint8Array([PS_OPCODE.IFrameRequest]).buffer);
            }
          }, 500);
        };
        dc.onmessage = (ev) => {
          if (!(ev.data instanceof ArrayBuffer)) return;
          const text = decodeUTF16Response(ev.data);
          if (!text) return;
          try {
            const msg = JSON.parse(text) as {
              event?: string;
              room?: string;
              isExterior?: boolean;
              id?: string;
            };
            if (msg.event === "roomChange" && msg.room) {
              onRoomRef.current(msg.room, Boolean(msg.isExterior));
            } else if (msg.event === "focusArtwork") {
              const found = ARTWORKS.find((a) => a.id === msg.id) ?? null;
              onFocusedRef.current(found);
            } else if (msg.event === "inspectArtwork" && msg.id) {
              const found = ARTWORKS.find((a) => a.id === msg.id);
              if (found) onInspectRef.current(found);
            }
          } catch {
            // Ignore non-JSON engine telemetry messages
          }
        };
      };

      // In Pixel Streaming 2 default flow UE5 is the offerer and creates the SCTP data channel;
      // do not pre-create a competing data channel before setRemoteDescription(offer).
      pc.ondatachannel = (ev) => bindDataChannel(ev.channel);
      return pc;
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(String(event.data));
        if (msg.type === "ping") {
          ws.send(JSON.stringify({ type: "pong", time: msg.time }));
        } else if (msg.type === "config") {
          setupPeerConnection(msg.peerConnectionOptions);
          // Request list of streams (Pixel Streaming 2)
          ws.send(JSON.stringify({ type: "listStreamers" }));
        } else if (msg.type === "streamerList" && Array.isArray(msg.ids)) {
          if (msg.ids.length > 0) {
            ws.send(JSON.stringify({ type: "subscribe", streamerId: msg.ids[0] }));
          }
        } else if (msg.type === "offer") {
          const pc = pcRef.current ?? setupPeerConnection();
          let offerSdp = String(msg.sdp ?? "");
          // Firefox fails to negotiate if UE5 sends 15+ RTP header extensions (abs-capture-time);
          // strip it matching Epic's official PeerConnectionController.ts.
          if (navigator.userAgent.includes("Firefox")) {
            offerSdp = offerSdp.replace(
              /^a=extmap:\d+ http:\/\/www\.webrtc\.org\/experiments\/rtp-hdrext\/abs-capture-time\r?\n/gm,
              ""
            );
          }
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: "offer", sdp: offerSdp })
          );
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(
            JSON.stringify({
              type: "answer",
              sdp: pc.localDescription?.sdp ?? answer.sdp,
            })
          );
        } else if (msg.type === "iceCandidate" && msg.candidate && pcRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
        }
      } catch (err) {
        console.warn("[PixelStreamingViewer] Signaling/WebRTC error:", err);
      }
    };

    ws.onerror = () => {
      if (!connectedOnce && !cancelled) {
        window.clearTimeout(fallbackTimer);
        updateStatus("fallback");
        onFallbackRef.current();
      }
    };

    ws.onclose = () => {
      if (!connectedOnce && !cancelled) {
        window.clearTimeout(fallbackTimer);
        updateStatus("fallback");
        onFallbackRef.current();
      } else if (!cancelled) {
        updateStatus("disconnected");
      }
    };

    // Forward WASD/Arrows + Wheel + Mouse drag to Unreal Engine 5 when active
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const dc = dcRef.current;
      if (!dc || dc.readyState !== "open") return;
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") {
        onRoomRef.current("Recorrido UE5 RTX", false);
      }
      const buf = new Uint8Array([PS_OPCODE.KeyDown, e.keyCode & 0xff, e.repeat ? 1 : 0]);
      dc.send(buf.buffer);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const dc = dcRef.current;
      if (!dc || dc.readyState !== "open") return;
      const buf = new Uint8Array([PS_OPCODE.KeyUp, e.keyCode & 0xff]);
      dc.send(buf.buffer);
    };
    const onWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      const dc = dcRef.current;
      if (!dc || dc.readyState !== "open") return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(65535, Math.round(((e.clientX - rect.left) / rect.width) * 65535)));
      const ny = Math.max(0, Math.min(65535, Math.round(((e.clientY - rect.top) / rect.height) * 65535)));
      const buf = new ArrayBuffer(7);
      const view = new DataView(buf);
      view.setUint8(0, PS_OPCODE.MouseWheel);
      view.setInt16(1, Math.max(-32000, Math.min(32000, -Math.round(e.deltaY))), true);
      view.setUint16(3, nx, true);
      view.setUint16(5, ny, true);
      dc.send(buf);
      emitUIInteraction({ action: "scroll", delta: e.deltaY });
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("wheel", onWheel);
      dcRef.current?.close();
      pcRef.current?.close();
      ws.close();
    };
  }, [signallingUrl, emitUIInteraction, requestKeyframe]);

  const sendMouse = (
    opcode: number,
    e: React.PointerEvent<HTMLDivElement>,
    includeDelta = false
  ) => {
    if (!activeRef.current) return;
    const dc = dcRef.current;
    const el = containerRef.current;
    if (!dc || dc.readyState !== "open" || !el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(65535, Math.round(((e.clientX - rect.left) / rect.width) * 65535)));
    const ny = Math.max(0, Math.min(65535, Math.round(((e.clientY - rect.top) / rect.height) * 65535)));
    if (includeDelta) {
      const buf = new ArrayBuffer(9);
      const view = new DataView(buf);
      view.setUint8(0, opcode);
      view.setUint16(1, nx, true);
      view.setUint16(3, ny, true);
      view.setInt16(5, Math.round(e.movementX), true);
      view.setInt16(7, Math.round(e.movementY), true);
      dc.send(buf);
    } else {
      const buf = new ArrayBuffer(6);
      const view = new DataView(buf);
      view.setUint8(0, opcode);
      view.setUint8(1, e.button);
      view.setUint16(2, nx, true);
      view.setUint16(4, ny, true);
      dc.send(buf);
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => sendMouse(PS_OPCODE.MouseDown, e)}
      onPointerUp={(e) => sendMouse(PS_OPCODE.MouseUp, e)}
      onPointerMove={(e) => sendMouse(PS_OPCODE.MouseMove, e, true)}
      className="relative h-full w-full overflow-hidden bg-[#0E0E0D]"
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="h-full w-full object-cover"
      />

      {status === "connecting" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0E0E0D]/80">
          <div className="rounded-full border border-[#C8A96A]/40 bg-[#0E0E0D]/90 px-5 py-2.5 text-[11px] uppercase tracking-[0.22em] text-[#F4F1EA]">
            Conectando con Unreal Engine 5 RTX Lumen…
          </div>
        </div>
      )}

      {needsPlayClick && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0E0E0D]/60">
          <button
            type="button"
            onClick={() => {
              const vid = videoRef.current;
              if (vid) {
                vid.muted = true;
                vid.play().then(() => setNeedsPlayClick(false)).catch(() => {});
              }
              requestKeyframe();
            }}
            className="rounded-full bg-[#F4F1EA] px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#0E0E0D] shadow-lg hover:bg-[#C8A96A]"
          >
            Iniciar transmisión UE5 RTX
          </button>
        </div>
      )}
    </div>
  );
}
