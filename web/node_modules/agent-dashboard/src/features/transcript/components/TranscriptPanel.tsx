/**
 * Real-time Speech-to-Text Transcript Panel.
 *
 * Listens to the current session's transcript lines in the Zustand store
 * and renders formatted speech bubbles with auto-scroll focus.
 */

import { useEffect, useRef } from 'react';
import { useAgentStore, type TranscriptLine } from '@/app/store';
import { MessageSquare, ShieldCheck, Sparkles, User } from 'lucide-react';

export function TranscriptPanel() {
  const activeSessionId = useAgentStore((state) => state.activeSessionId);
  const transcripts = useAgentStore((state) => state.transcripts);
  
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeTranscript = activeSessionId ? transcripts[activeSessionId] ?? [] : [];

  // Auto-scroll effect on new segments
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTranscript.length]);

  if (!activeSessionId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted">
        <MessageSquare className="w-8 h-8 text-muted-foreground/30 mb-2" />
        <p className="text-xs">No active conversation segment</p>
      </div>
    );
  }

  const renderBubbleHeader = (line: TranscriptLine) => {
    switch (line.speaker) {
      case 'AGENT':
        return (
          <span className="text-[10px] font-bold tracking-wider text-primary uppercase flex items-center gap-1 mb-1">
            <User className="w-3 h-3 text-primary" />
            Agent (You) • {line.timestamp}
          </span>
        );
      case 'CUSTOMER':
        return (
          <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase flex items-center gap-1 mb-1">
            <User className="w-3 h-3 text-muted-foreground" />
            Customer • {line.timestamp}
          </span>
        );
      case 'AI_BOT':
        return (
          <span className="text-[10px] font-bold tracking-wider text-teal-400 uppercase flex items-center gap-1 mb-1">
            <Sparkles className="w-3 h-3 text-teal-400" />
            EngageFlow AI Intake • {line.timestamp}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface/10 border border-card-border rounded-xl overflow-hidden">
      {/* Panel Header */}
      <div className="p-4 border-b border-card-border bg-card/45 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
          <MessageSquare className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-white tracking-wider uppercase">
            Live Audio Transcript
          </h3>
          <p className="text-[10px] text-muted">Streamed using real-time STT</p>
        </div>
      </div>

      {/* Bubbles Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[180px]">
        {activeTranscript.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8">
            <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center text-muted-foreground/30 mb-2 border border-card-border/50 animate-pulse">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-xs text-muted-foreground max-w-[180px]">
              Waiting for customer speech to stream live segments...
            </p>
          </div>
        ) : (
          activeTranscript.map((line, idx) => {
            const isAgent = line.speaker === 'AGENT';
            const isSystem = line.speaker === 'SYSTEM';
            const isAi = line.speaker === 'AI_BOT';

            if (isSystem) {
              return (
                <div
                  key={idx}
                  className="flex justify-center text-center py-1.5 animate-fade-in"
                >
                  <p className="text-[10px] font-semibold text-muted italic bg-card-border/30 px-3 py-1 rounded-full border border-card-border/50">
                    📢 {line.text} • {line.timestamp}
                  </p>
                </div>
              );
            }

            return (
              <div
                key={idx}
                className={`flex flex-col max-w-[80%] animate-fade-in ${
                  isAgent ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                {renderBubbleHeader(line)}

                <div
                  className={`p-3.5 rounded-2xl border text-sm leading-relaxed ${
                    isAgent
                      ? 'bg-gradient-to-br from-primary/10 to-purple-500/10 border-primary/20 text-white rounded-tr-sm'
                      : isAi
                      ? 'bg-teal-500/5 border-teal-500/20 text-teal-100 rounded-tl-sm'
                      : 'bg-card border-card-border text-white-90 rounded-tl-sm'
                  }`}
                >
                  <p className="margin-0">{line.text}</p>
                </div>
              </div>
            );
          })
        )}
        {/* Element to attach scrolling focus anchor */}
        <div ref={scrollRef} />
      </div>
    </div>
  );
}
