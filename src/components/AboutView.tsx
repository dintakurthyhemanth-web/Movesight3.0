import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  Languages,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import demoVideoUrl from '../assets/videos/movesight_demo_15s.mp4';
import { TRANSIT_ARTWORKS } from '../data/sampleAssets';
import { TransitPageHeader } from './TransitPageHeader';
import { DEFAULT_SAFETY_DISCLAIMER, SUPPORTED_LANGUAGES } from '../utils/movesightLogic';
import type { AppSection, BackendCapabilities } from '../types/movesight';

interface AboutViewProps {
  capabilities: BackendCapabilities | null;
  onNavigate: (section: AppSection) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ capabilities, onNavigate }) => {
  const sarvamServices = [
    {
      name: 'Sarvam 105B',
      role: 'Context-aware sign interpretation & voice chat grounded in transit knowledge',
      live: Boolean(capabilities?.sarvamServices.interpretation105b),
    },
    {
      name: 'Sarvam Mayura v1',
      role: 'Multilingual translation preserving station names, train IDs, and platform numbers',
      live: Boolean(capabilities?.sarvamServices.translateMayura),
    },
    {
      name: 'Sarvam Bulbul v3',
      role: 'Natural Indian-accented spoken guidance across 7 selectable voice speakers',
      live: Boolean(capabilities?.sarvamServices.ttsBulbul),
    },
    {
      name: 'Sarvam Saaras v4',
      role: 'Speech-to-text transcription for hands-free commuter voice commands',
      live: Boolean(capabilities?.sarvamServices.sttSaaras),
    },
    {
      name: 'Sarvam Document AI',
      role: 'Public notice and circular parsing alongside Gemini Document Reader',
      live: Boolean(capabilities?.sarvamServices.documentAi),
    },
  ];

  const pipelineSteps = [
    {
      step: '01',
      title: 'Vision OCR',
      detail: 'Extracts verbatim text, directional arrows, and warning symbols with confidence grading.',
      icon: <Camera className="h-5 w-5" aria-hidden="true" />,
    },
    {
      step: '02',
      title: 'Knowledge Retrieval',
      detail: 'Verified Indian railway & metro symbol rules supply grounded context without fabricating directions.',
      icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
    },
    {
      step: '03',
      title: 'Sarvam 105B Reasoning',
      detail: 'Generates short, calm spoken instructions strictly from legible signs and blocks blurry captures.',
      icon: <Cpu className="h-5 w-5" aria-hidden="true" />,
    },
    {
      step: '04',
      title: 'Mayura v1 Translation',
      detail: 'Adapts instructions across English, Telugu, and Hindi while keeping platform numbers intact.',
      icon: <Languages className="h-5 w-5" aria-hidden="true" />,
    },
    {
      step: '05',
      title: 'Bulbul v3 Voice',
      detail: 'Reads the final instruction aloud with real-time waveform feedback and selectable speakers.',
      icon: <Volume2 className="h-5 w-5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="ms-enter space-y-6 pb-10">
      <TransitPageHeader
        kicker="About MoveSight · Turning Signs Into Sound"
        title="Making public transit signs audible across India."
        description="MoveSight helps blind and visually impaired commuters understand railway station boards, platform numbers, directional arrows, warnings, and printed notices by turning visual information into clear spoken guidance in their preferred Indian language."
        artwork={TRANSIT_ARTWORKS.stationGoldenHour}
        bottomSlot={
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)]/90 p-5">
              <h2 className="text-lg font-bold text-[var(--ms-ink)]">The Problem</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ms-ink-muted)]">
                Busy railway stations, metros, and bus terminals rely heavily on hanging boards,
                directional arrows, warning triangles, and pasted delay notices. Without instant
                access to that printed information, commuters must wait or rely entirely on others to
                read basic directions.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)]/90 p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ms-ink)]">
                <HeartHandshake className="h-5 w-5 text-[var(--ms-teal)]" aria-hidden="true" />
                Our Mission &amp; Social Impact
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ms-ink-muted)]">
                MoveSight combines accessible high-contrast UI, honest uncertainty checks, and
                Sarvam AI multilingual voice models to deliver calm, dependable sign reading across{' '}
                {SUPPORTED_LANGUAGES.length} major Indian languages.
              </p>
            </div>
          </div>
        }
      />

      {/* Architecture Pipeline */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--ms-ink)]">
          System Architecture
        </h2>
        <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
          Every scan passes through five transparent stages before speech reaches the commuter.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {pipelineSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-teal)]">
                  {item.icon}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-[var(--ms-accent)]">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-[var(--ms-ink)]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ms-ink-muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Sarvam AI Integrations */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ms-ink)]">
              Sarvam AI Integrations
            </h2>
            <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
              Real server-side integrations powering multilingual interpretation and Indian voices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('languages')}
            className="ms-btn-press inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[var(--ms-accent)] px-4 py-2 text-xs font-bold text-[var(--ms-accent-ink)] hover:bg-[var(--ms-accent-hover)]"
          >
            Run Live Language Tests
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sarvamServices.map((svc) => (
            <div
              key={svc.name}
              className="rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ms-ink)]">{svc.name}</h3>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    svc.live ? 'text-[var(--ms-teal)]' : 'text-[var(--ms-ink-muted)]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {svc.live ? 'Active' : 'Fallback ready'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ms-ink-muted)]">{svc.role}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Embedded 15s Walkthrough Video */}
      <section className="rounded-3xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-6 shadow-sm sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--ms-ink)]">
          15-Second Product Walkthrough
        </h2>
        <p className="mt-1 text-sm text-[var(--ms-ink-muted)]">
          Captured live with MoveSight and narrated using Sarvam Bulbul v3 human voice synthesis.
        </p>
        <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[#1F1B16]">
          <video
            src={demoVideoUrl}
            controls
            playsInline
            preload="metadata"
            aria-label="MoveSight 15-second walkthrough video narrated with Sarvam Bulbul v3 voice"
            className="aspect-video w-full object-cover"
          />
        </div>
      </section>

      {/* Safety Notice */}
      <aside className="flex items-start gap-3 rounded-2xl border border-[var(--ms-warn-border)] bg-[var(--ms-warn-bg)] p-5 text-[var(--ms-warn-ink)]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ms-accent)]" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-bold">Safety Principle</h2>
          <p className="mt-1 text-sm leading-relaxed">{DEFAULT_SAFETY_DISCLAIMER}</p>
        </div>
      </aside>
    </div>
  );
};
