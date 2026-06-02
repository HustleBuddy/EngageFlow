import { useState } from 'react';
import { useAgentStore, type EngagementSession } from '@/app/store';
import { logger, tracker } from '@/shared/utils/telemetry';
import { Phone, Video, Users, History, Play } from 'lucide-react';

export function SessionQueue() {
  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    updateSessionStatus,
    addSession,
    auth,
  } = useAgentStore();

  const [activeTab, setActiveTab] = useState<'queue' | 'active' | 'history'>('queue');

  // Filter sessions based on status
  const waitingSessions = sessions.filter((s) => s.status === 'WAITING' || s.status === 'ASSIGNED' || s.status === 'CREATED');
  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED' || s.status === 'REJECTED');

  const handleAcceptSession = (sessionId: string) => {
    logger.info('Agent accepted customer engagement session', { sessionId });
    updateSessionStatus(sessionId, 'ACTIVE');
    setActiveSessionId(sessionId);
    tracker.track('agent_session_accepted', { sessionId });
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'VIDEO_WIDGET':
        return <Video className="w-4 h-4 text-primary" />;
      default:
        return <Phone className="w-4 h-4 text-info" />;
    }
  };

  const getEntryPointLabel = (entryPoint: string) => {
    return entryPoint.replace('_', ' ');
  };

  const renderSessionCard = (session: EngagementSession) => {
    const isSelected = activeSessionId === session.id;
    const isWaiting = session.status === 'WAITING' || session.status === 'ASSIGNED';

    return (
      <div
        key={session.id}
        onClick={() => {
          if (!isWaiting) {
            setActiveSessionId(session.id);
          }
        }}
        className={`p-4 rounded-xl transition-all duration-300 ${
          isWaiting ? 'cursor-default' : 'cursor-pointer'
        } ${
          isSelected
            ? 'bg-primary/10 border border-primary shadow-glow'
            : 'bg-surface/50 border border-card-border hover:border-card-border-active'
        }`}
      >
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
            {getChannelIcon(session.channel)}
            <span className="text-sm font-semibold text-white">
              {session.customerName}
            </span>
          </div>
          <div>
            {session.status === 'ACTIVE' && (
              <span className="badge-success">ACTIVE</span>
            )}
            {session.status === 'WAITING' && (
              <span className="badge-warning">QUEUED</span>
            )}
            {session.status === 'COMPLETED' && (
              <span className="badge-neutral">DONE</span>
            )}
          </div>
        </div>

        <p className="text-xs text-muted mb-3 flex items-center gap-1.5">
          <span>Id: {session.id.substring(0, 8)}</span>
          <span>•</span>
          <span className="capitalize">{getEntryPointLabel(session.entryPoint).toLowerCase()}</span>
        </p>

        {isWaiting && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAcceptSession(session.id);
            }}
            className="w-full py-2 btn-glow text-xs flex items-center justify-center gap-1.5"
          >
            <Play className="w-3 h-3 fill-current" />
            Accept Engagement Call
          </button>
        )}
      </div>
    );
  };

  return (
    <aside className="w-80 border-r border-card-border bg-surface/20 flex flex-col h-full">
      {/* Sidebar Header Tabs */}
      <div className="flex border-b border-card-border">
        <button
          onClick={() => setActiveTab('queue')}
          className={`flex-1 py-4 text-xs font-semibold tracking-wider uppercase text-center border-b-2 transition-all duration-200 ${
            activeTab === 'queue'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted hover:text-white'
          }`}
        >
          Queue ({waitingSessions.length})
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`flex-1 py-4 text-xs font-semibold tracking-wider uppercase text-center border-b-2 transition-all duration-200 ${
            activeTab === 'active'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted hover:text-white'
          }`}
        >
          My Active ({activeSessions.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-4 text-xs font-semibold tracking-wider uppercase text-center border-b-2 transition-all duration-200 ${
            activeTab === 'history'
              ? 'border-primary text-primary bg-primary/5'
              : 'border-transparent text-muted hover:text-white'
          }`}
        >
          History ({pastSessions.length})
        </button>
      </div>

      {/* Manual Session Loader */}
      <div className="p-4 border-b border-card-border bg-black/10">
        <label className="block text-[10px] uppercase tracking-wider font-semibold text-muted mb-1.5">
          Load Real Session (Local Dev)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Paste Session UUID"
            className="flex-1 bg-input border border-input-border text-xs px-2.5 py-1.5 rounded-lg outline-none text-white focus:border-primary/50"
            id="manual-session-id-input"
            autoComplete="off"
          />
          <button
            onClick={async () => {
              const input = document.getElementById('manual-session-id-input') as HTMLInputElement;
              const sid = input?.value?.trim();
              if (sid) {
                try {
                  const response = await fetch(`/api/v1/sessions/${sid}`, {
                    headers: {
                      'Authorization': `Bearer ${auth?.token}`,
                      'X-Tenant-Id': auth?.tenantId || '',
                    }
                  });
                  if (!response.ok) throw new Error('Session not found');
                  const data = await response.json();
                  
                  // Add real session to the dashboard store
                  addSession({
                    id: data.id,
                    tenantId: data.tenantId,
                    customerId: data.customerId,
                    customerName: 'Customer (' + data.customerId.substring(0, 4) + ')',
                    status: data.status,
                    channel: 'VIDEO_WIDGET',
                    entryPoint: 'WEB_WIDGET',
                    consentGranted: true,
                    createdAt: data.createdAt,
                    customerDisplayName: 'Customer',
                  });
                  input.value = '';
                } catch (err) {
                  alert('Failed to load session: ' + err);
                }
              }
            }}
            className="px-3 py-1.5 bg-primary text-primary-foreground text-xs rounded-lg font-semibold hover:bg-primary/90 transition-colors"
          >
            Load
          </button>
        </div>
      </div>

      {/* Queue Lists Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'queue' && (
          <>
            {waitingSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted">Queue is empty</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                  Incoming widgets calls will appear here in real time.
                </p>
              </div>
            ) : (
              waitingSessions.map(renderSessionCard)
            )}
          </>
        )}

        {activeTab === 'active' && (
          <>
            {activeSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Phone className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted">No active sessions</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                  Accept an incoming session from the queue tab to start your engagement.
                </p>
              </div>
            ) : (
              activeSessions.map(renderSessionCard)
            )}
          </>
        )}

        {activeTab === 'history' && (
          <>
            {pastSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <History className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted">No past logs</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Completed sessions will appear here.
                </p>
              </div>
            ) : (
              pastSessions.map(renderSessionCard)
            )}
          </>
        )}
      </div>

      {/* Status Footer */}
      <div className="p-4 border-t border-card-border bg-black/20 flex items-center justify-between text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-success" />
          <span>Realtime Stream Active</span>
        </div>
        <div className="font-mono text-muted-foreground">
          {sessions.length} sessions
        </div>
      </div>
    </aside>
  );
}
