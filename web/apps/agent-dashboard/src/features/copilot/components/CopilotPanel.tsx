/**
 * AI Copilot Panel Component.
 *
 * Renders live, RAG-retrieved response suggestions, manages agent feedback
 * telemetry hooks, and supports pushing suggestions directly to the live call chat.
 */

import { useState } from 'react';
import { useAgentStore, type AiSuggestion } from '@/app/store';
import { logger, tracker } from '@/shared/utils/telemetry';
import { Sparkles, ThumbsUp, ThumbsDown, Send, Check, BookOpen } from 'lucide-react';

export function CopilotPanel() {
  const activeSessionId = useAgentStore((state) => state.activeSessionId);
  const aiSuggestions = useAgentStore((state) => state.aiSuggestions);
  
  const addTranscriptLine = useAgentStore((state) => state.addTranscriptLine);
  const clearSuggestions = useAgentStore((state) => state.clearSuggestions);

  const [acceptedId, setAcceptedId] = useState<string | null>(null);

  const suggestions = activeSessionId ? aiSuggestions[activeSessionId] ?? [] : [];

  const handleSendToChat = (suggestion: AiSuggestion) => {
    if (!activeSessionId) return;

    logger.info('Agent accepted and sent AI suggestion to call chat', { suggestionId: suggestion.id });
    
    // Simulate pushing the AI-guided response into the active dialogue stream
    addTranscriptLine(activeSessionId, {
      speaker: 'AGENT',
      text: suggestion.recommendation,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      isFinal: true,
    });

    setAcceptedId(suggestion.id);
    setTimeout(() => setAcceptedId(null), 2000);

    tracker.track('ai_suggestion_accepted', {
      sessionId: activeSessionId,
      suggestionId: suggestion.id,
      confidence: suggestion.confidence,
    });
  };

  const handleDismiss = (suggestionId: string) => {
    if (!activeSessionId) return;
    logger.info('Agent dismissed AI suggestion', { suggestionId });
    tracker.track('ai_suggestion_dismissed', { sessionId: activeSessionId, suggestionId });
    
    // We can clear or filter if we wanted, for simplicity let's just clear
    clearSuggestions(activeSessionId);
  };

  const getConfidenceBadgeColor = (confidence: number) => {
    if (confidence >= 0.9) return 'bg-success/20 text-success border-success/30';
    if (confidence >= 0.75) return 'bg-warning/20 text-warning border-warning/30';
    return 'bg-destructive/20 text-destructive border-destructive/30';
  };

  if (!activeSessionId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center text-muted">
        <Sparkles className="w-8 h-8 text-muted-foreground/30 mb-2 animate-pulse" />
        <p className="text-xs">Waiting for active voice channel...</p>
      </div>
    );
  }

  return (
    <aside aria-label="AI Copilot Assistant" className="w-96 border-s border-card-border bg-surface/20 flex flex-col h-full">
      {/* Panel Header */}
      <div className="p-4 border-b border-card-border bg-card/45 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center text-primary border border-primary/20 shadow-glow">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-white tracking-wider uppercase">
            AI Copilot Assistant
          </h3>
          <p className="text-[10px] text-muted">Realtime RAG KB Recommendations</p>
        </div>
      </div>

      {/* Suggestions List Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[300px]">
        {suggestions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <Sparkles className="w-10 h-10 text-muted-foreground/20 mb-3 animate-pulse" />
            <p className="text-sm font-semibold text-muted">Copilot is listening</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
              Suggestions will populate dynamically as the audio stream transcribes.
            </p>
          </div>
        ) : (
          suggestions.map((s) => (
            <div
              key={s.id}
              className="glass-card p-5 border border-primary/20 bg-primary/5 hover:border-primary/45 hover:bg-primary/10 transition-all duration-300 flex flex-col gap-4 animate-fade-in"
            >
              {/* Header: Title + Confidence Ratio */}
              <div className="flex justify-between items-start">
                <h4 className="text-sm font-bold text-white leading-tight">
                  {s.title}
                </h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getConfidenceBadgeColor(s.confidence)}`}>
                  {Math.round(s.confidence * 100)}% Match
                </span>
              </div>

              {/* Recommendation Body */}
              <p className="text-xs leading-relaxed text-white-90">
                {s.recommendation}
              </p>

              {/* Citation Link */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-card-border/50 text-[10px] text-muted leading-none">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
                <span className="truncate">Source: {s.citation}</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1.5">
                <button
                  onClick={() => handleSendToChat(s)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                    acceptedId === s.id
                      ? 'bg-success text-white-95'
                      : 'btn-glow py-2 hover:scale-100 hover:shadow-none'
                  }`}
                  disabled={acceptedId === s.id}
                >
                  {acceptedId === s.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Sent to Chat</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 fill-current" />
                      <span>Send to Customer Chat</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleDismiss(s.id)}
                  className="px-3 py-2 btn-outline rounded-lg text-xs hover:border-destructive/40 hover:text-destructive text-muted-foreground/60 transition-all duration-200"
                  title="Dismiss recommendation"
                >
                  Dismiss
                </button>
              </div>

              {/* Feedback auditing controls */}
              <div className="flex justify-between items-center text-[10px] text-muted-foreground pt-1">
                <span>Was this suggestion helpful?</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      logger.debug('Agent upvoted AI suggestion');
                      tracker.track('ai_suggestion_accepted', { id: s.id, vote: 'UPVOTE' });
                    }}
                    className="p-1 hover:text-white transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      logger.debug('Agent downvoted AI suggestion');
                      tracker.track('ai_suggestion_dismissed', { id: s.id, vote: 'DOWNVOTE' });
                    }}
                    className="p-1 hover:text-white transition-colors"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
