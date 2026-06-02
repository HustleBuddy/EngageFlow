/**
 * Real-time Speech-to-Text Transcript Panel.
 *
 * Listens to the current session's transcript lines in the Zustand store,
 * filters matching query keywords with secure mark highlights, exposes file downloads,
 * and renders formatted speech bubbles with auto-scroll focus.
 */

import { useEffect, useRef, useState } from 'react';
import { useAgentStore, type TranscriptLine } from '@/app/store';
import { MessageSquare, ShieldCheck, Sparkles, User, Search, Download } from 'lucide-react';

export function TranscriptPanel() {
  const activeSessionId = useAgentStore((state) => state.activeSessionId);
  const transcripts = useAgentStore((state) => state.transcripts);
  
  const [searchQuery, setSearchQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeTranscript = activeSessionId ? transcripts[activeSessionId] ?? [] : [];

  // Filter transcript lines based on case-insensitive search
  const filteredTranscript = activeTranscript.filter(line => 
    line.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    line.speaker.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Auto-scroll effect on new segments
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTranscript.length]);

  // Clean search query on active session change
  useEffect(() => {
    setSearchQuery('');
  }, [activeSessionId]);

  if (!activeSessionId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted">
        <MessageSquare className="w-8 h-8 text-muted-foreground/30 mb-2" />
        <p className="text-xs">No active conversation segment</p>
      </div>
    );
  }

  // Safe split-text keyword highlighter mapping (XSS protected)
  const highlightText = (text: string, search: string) => {
    if (!search.trim()) return <span>{text}</span>;
    
    // Escape regex characters
    const escapedSearch = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`(${escapedSearch})`, 'gi');
    const parts = text.split(regex);
    
    return (
      <span>
        {parts.map((part, i) => 
          regex.test(part) ? (
            <mark key={i} className="bg-yellow-500/30 text-yellow-100 rounded px-0.5 font-semibold">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  const handleDownloadTxt = () => {
    const content = activeTranscript
      .map(l => `[${l.timestamp}] ${l.speaker}: ${l.text}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcript-${activeSessionId}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(activeTranscript, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcript-${activeSessionId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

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
      <div className="p-4 border-b border-card-border bg-card/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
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

        {/* Search and Downloads Capsule */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Keyword Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search transcript..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 bg-surface/40 border border-card-border/60 rounded-lg text-xs text-white placeholder-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors w-36 sm:w-44"
            />
          </div>

          {/* Download Exports */}
          {activeTranscript.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                onClick={handleDownloadTxt}
                title="Download TXT"
                className="px-2 py-1 text-[9px] font-bold bg-card-border/30 hover:bg-card-border/60 text-muted hover:text-white rounded-md border border-card-border/50 transition-colors uppercase tracking-wider flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                TXT
              </button>
              <button
                onClick={handleDownloadJson}
                title="Download JSON"
                className="px-2 py-1 text-[9px] font-bold bg-card-border/30 hover:bg-card-border/60 text-muted hover:text-white rounded-md border border-card-border/50 transition-colors uppercase tracking-wider flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                JSON
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bubbles Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[180px]">
        {filteredTranscript.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8">
            <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center text-muted-foreground/30 mb-2 border border-card-border/50">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-xs text-muted-foreground max-w-[180px]">
              {searchQuery ? 'No segments match your search criteria' : 'Waiting for customer speech to stream live segments...'}
            </p>
          </div>
        ) : (
          filteredTranscript.map((line, idx) => {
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
                    📢 {highlightText(line.text, searchQuery)} • {line.timestamp}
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
                  <p className="margin-0">{highlightText(line.text, searchQuery)}</p>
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
