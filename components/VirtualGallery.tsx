"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ARTWORKS,
  SECTIONS,
  VIEWPOINTS,
  type Artwork,
} from "@/data/artworks";
import { Header } from "@/components/Header";
import { TourHud } from "@/components/TourHud";
import { SakuraCanvas } from "@/components/SakuraCanvas";
import { EntranceStage } from "@/components/EntranceStage";
import { GalleryHall } from "@/components/GalleryHall";
import { ContactRoom } from "@/components/ContactRoom";
import { ArtworkModal } from "@/components/ArtworkModal";
import { IndexDrawer } from "@/components/IndexDrawer";

gsap.registerPlugin(ScrollTrigger);

export function VirtualGallery() {
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const overlayOpen = selectedArtwork !== null || indexOpen;

  // Determine current viewpoint metadata from scroll progress
  const activeViewpoint = useMemo(() => {
    return (
      VIEWPOINTS.find(
        (v) => progress >= v.range[0] && progress < v.range[1]
      ) ?? VIEWPOINTS[VIEWPOINTS.length - 1]
    );
  }, [progress]);

  // Smooth scroll helper using Lenis to a normalized progress (0.0 -> 1.0)
  const scrollToProgress = useCallback((targetProgress: number) => {
    const lenis = lenisRef.current;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const targetY = Math.round(
      Math.min(1, Math.max(0, targetProgress)) * maxScroll
    );

    if (lenis) {
      lenis.scrollTo(targetY, {
        duration: 1.4,
        easing: (t) => 1 - Math.pow(1 - t, 4),
      });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  }, []);

  // Initialize Lenis + GSAP ScrollTrigger sync
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !reducedMotion,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;

    const onScroll = () => {
      ScrollTrigger.update();
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressRef.current = p;
      setProgress(p);
    };

    lenis.on("scroll", onScroll);

    const ticker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    // Trigger initial calculation
    onScroll();

    return () => {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock/unlock Lenis when modal or drawer is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (overlayOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [overlayOpen]);

  // Navigate between artworks inside Lightbox
  const handleModalNavigate = useCallback((direction: "prev" | "next") => {
    setSelectedArtwork((current) => {
      if (!current) return null;
      const idx = ARTWORKS.findIndex((a) => a.id === current.id);
      if (idx === -1) return current;
      const nextIdx =
        direction === "next"
          ? (idx + 1) % ARTWORKS.length
          : (idx - 1 + ARTWORKS.length) % ARTWORKS.length;
      return ARTWORKS[nextIdx];
    });
  }, []);

  // Hybrid Keyboard Navigation (SECTIONS anchors + Escape to close overlays)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (selectedArtwork) {
          setSelectedArtwork(null);
          return;
        }
        if (indexOpen) {
          setIndexOpen(false);
          return;
        }
      }

      // If Lightbox is open, allow Left/Right arrows to cycle artworks
      if (selectedArtwork) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleModalNavigate("next");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleModalNavigate("prev");
        }
        return;
      }

      // Disable section navigation while drawer is open
      if (indexOpen) return;

      const isNext =
        e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === " ";
      const isPrev = e.key === "ArrowUp" || e.key === "ArrowLeft";

      if (!isNext && !isPrev) return;

      e.preventDefault();
      const currentP = progressRef.current;
      const eps = 0.025;

      if (isNext) {
        const nextAnchor = SECTIONS.find((s) => s > currentP + eps);
        if (nextAnchor !== undefined) {
          scrollToProgress(nextAnchor);
        }
      } else if (isPrev) {
        const prevAnchors = SECTIONS.filter((s) => s < currentP - eps);
        const prevAnchor = prevAnchors[prevAnchors.length - 1];
        if (prevAnchor !== undefined) {
          scrollToProgress(prevAnchor);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedArtwork, indexOpen, handleModalNavigate, scrollToProgress]);

  return (
    <div className="relative min-h-screen bg-[#0E0E0D] text-[#F4F1EA]">
      {/* Imperceptible Film Grain Overlay (opacity: 0.03) */}
      <div aria-hidden="true" className="film-grain" />

      {/* Real-time Sakura Petals Canvas Overlay */}
      <SakuraCanvas progressRef={progressRef} />

      {/* Fixed Minimalist Editorial Header */}
      <Header
        activeLabel={activeViewpoint.label}
        onOpenIndex={() => setIndexOpen(true)}
        onGoHome={() => scrollToProgress(0)}
      />

      {/* Main Scroll Flow */}
      <main>
        {/* 0% - 40%: Exterior Patio + Threshold Dolly-In */}
        <EntranceStage
          progress={progress}
          onEnterGallery={() => scrollToProgress(SECTIONS[2])}
        />

        {/* 40% - 80%: Main Gallery — 16 Curated Artworks */}
        <GalleryHall
          artworks={ARTWORKS}
          onSelectArtwork={(work) => setSelectedArtwork(work)}
        />

        {/* 80% - 100%: Closing / Contact Room */}
        <ContactRoom
          onBackToTop={() => scrollToProgress(0)}
          onOpenIndex={() => setIndexOpen(true)}
        />
      </main>

      {/* Fixed Bottom HUD Footer */}
      <TourHud viewpoint={activeViewpoint} progress={progress} />

      {/* Artwork Lightbox Modal with Texture Zoom */}
      <ArtworkModal
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={handleModalNavigate}
      />

      {/* Catalog Index Drawer with Technique Filters & Hover Preview */}
      <IndexDrawer
        open={indexOpen}
        artworks={ARTWORKS}
        onClose={() => setIndexOpen(false)}
        onSelectArtwork={(work) => setSelectedArtwork(work)}
      />
    </div>
  );
}
