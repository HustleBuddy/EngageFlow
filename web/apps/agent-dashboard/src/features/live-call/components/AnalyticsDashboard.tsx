import { useState, useEffect } from 'react';
import { Phone, CheckCircle, Clock, ShieldCheck, Sparkles, TrendingUp, RotateCw, Activity, AlertCircle } from 'lucide-react';
import { logger } from '@/shared/utils/telemetry';
import { useAgentStore } from '@/app/store';

interface Metrics {
  totalSessions: number;
  completedSessions: number;
  totalDuration: number; // in seconds
  recordingSuccessCount: number;
  transcriptCoverageCount: number;
  summaryGenerationCount: number;
}

export function AnalyticsDashboard() {
  const auth = useAgentStore((state) => state.auth);
  const [metrics, setMetrics] = useState<Metrics>({
    totalSessions: 148,
    completedSessions: 142,
    totalDuration: 28400,
    recordingSuccessCount: 141,
    transcriptCoverageCount: 139,
    summaryGenerationCount: 135,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  
  // Real-time queue simulation state
  const [waitingQueue, setWaitingQueue] = useState([
    { id: '1', name: 'Robert Vance', channel: 'Voice', waitTime: '1m 24s', plan: 'Gold Plan' },
    { id: '2', name: 'Emily Thorne', channel: 'Video', waitTime: '0m 45s', plan: 'Platinum Club' },
    { id: '3', name: 'Marcus Brody', channel: 'Voice', waitTime: '3m 12s', plan: 'Standard Individual' },
  ]);

  // Fetch metrics from backend gateway if live
  const fetchLiveMetrics = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Load tenant credentials from the central Agent Store
      const token = auth?.token;
      const tenantId = auth?.tenantId || '00000000-0000-0000-0000-000000000000';
      
      const response = await fetch('/api/v1/analytics/kpis', {
        headers: {
          'X-Tenant-Id': tenantId,
          'Authorization': token ? `Bearer ${token}` : '',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to retrieve live metrics: ${response.statusText}`);
      }

      const data = await response.json();
      setMetrics({
        totalSessions: data.totalSessions,
        completedSessions: data.completedSessions,
        totalDuration: data.totalDuration,
        recordingSuccessCount: data.recordingSuccessCount,
        transcriptCoverageCount: data.transcriptCoverageCount,
        summaryGenerationCount: data.summaryGenerationCount,
      });
      setIsSimulated(false);
      setLastRefreshed(new Date());
      logger.info('Live analytics metrics loaded successfully');
    } catch (err: any) {
      // Gracefully fall back to simulated mode for local sandbox demo
      setError('Live backend offline. Seamlessly running in simulated sandbox mode.');
      setIsSimulated(true);
      logger.warn('Gateway connection error, running in simulated analytics mode', { error: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveMetrics();
  }, []);

  const handleRefresh = () => {
    fetchLiveMetrics();
  };

  // Simulation controls to add data increments on the fly
  const handleSimulateCall = () => {
    const randomDuration = Math.floor(Math.random() * 200) + 60; // 60s - 260s
    const successRecording = Math.random() > 0.05; // 95% success rate
    const successSummary = Math.random() > 0.08;   // 92% summary rate

    setMetrics((prev) => ({
      totalSessions: prev.totalSessions + 1,
      completedSessions: prev.completedSessions + 1,
      totalDuration: prev.totalDuration + randomDuration,
      recordingSuccessCount: prev.recordingSuccessCount + (successRecording ? 1 : 0),
      transcriptCoverageCount: prev.transcriptCoverageCount + 1,
      summaryGenerationCount: prev.summaryGenerationCount + (successSummary ? 1 : 0),
    }));

    // Randomize queue list
    if (Math.random() > 0.5) {
      setWaitingQueue((prev) => {
        const names = ['Liam Neeson', 'Sophia Loren', 'Bruce Wayne', 'Diana Prince', 'Clarice Starling'];
        const plans = ['Gold Plan', 'Platinum Club', 'Elite Enterprise'];
        const channels = ['Voice', 'Video'];
        const newQueue = [...prev];
        if (newQueue.length > 5) {
          newQueue.shift();
        }
        newQueue.push({
          id: Math.random().toString(),
          name: names[Math.floor(Math.random() * names.length)],
          channel: channels[Math.floor(Math.random() * channels.length)],
          waitTime: '0m 05s',
          plan: plans[Math.floor(Math.random() * plans.length)],
        });
        return newQueue;
      });
    }

    setLastRefreshed(new Date());
    logger.info('Simulated call completed. Incrementing analytics metrics.');
  };

  // Derived KPI formulas
  const avgDurationSeconds = metrics.completedSessions > 0 
    ? Math.floor(metrics.totalDuration / metrics.completedSessions) 
    : 0;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const recordingRate = metrics.completedSessions > 0
    ? ((metrics.recordingSuccessCount / metrics.completedSessions) * 100).toFixed(1)
    : '0.0';

  const transcriptCoverageRate = metrics.completedSessions > 0
    ? ((metrics.transcriptCoverageCount / metrics.completedSessions) * 100).toFixed(1)
    : '0.0';

  const summaryGenRate = metrics.completedSessions > 0
    ? ((metrics.summaryGenerationCount / metrics.completedSessions) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-6 bg-background h-full w-full">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-primary animate-pulse" />
            Workspace Analytics & Performance KPIs
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Real-time dashboard monitoring tenant engagement lifecycle and AI Copilot successes
          </p>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <span className="text-[10px] text-muted-foreground font-mono mr-1">
            Last updated: {lastRefreshed.toLocaleTimeString()}
          </span>

          <span className="text-[11px] font-mono text-muted-foreground bg-card border border-card-border px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isSimulated ? 'bg-amber-500 animate-pulse' : 'bg-success'}`} />
            {isSimulated ? 'Local Simulated Sandbox' : 'Live Gateway Active'}
          </span>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="btn-outline p-2.5 rounded-lg text-muted hover:text-white transition-all flex items-center gap-1.5"
            title="Refresh metrics"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Connection Notice / Warning banners */}
      {error && (
        <div className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Volumes Card */}
        <div className="glass-card p-5 border border-card-border hover:border-primary/20 transition-all hover:scale-[1.01] flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-2xl rounded-full pointer-events-none group-hover:bg-blue-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted tracking-wide uppercase">Call Volume</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Phone className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-white font-mono">{metrics.totalSessions}</div>
            <div className="text-[10px] text-muted mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              <span>Total customer connections established</span>
            </div>
          </div>
        </div>

        {/* Resolved Calls Card */}
        <div className="glass-card p-5 border border-card-border hover:border-success/20 transition-all hover:scale-[1.01] flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 blur-2xl rounded-full pointer-events-none group-hover:bg-emerald-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted tracking-wide uppercase">Completed Calls</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-success">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-white font-mono">{metrics.completedSessions}</div>
            <div className="text-[10px] text-muted mt-1 flex items-center gap-1">
              <span className="text-success font-semibold">
                {metrics.totalSessions > 0 ? ((metrics.completedSessions / metrics.totalSessions) * 100).toFixed(0) : '0'}%
              </span>
              <span>Resolution & completion rate</span>
            </div>
          </div>
        </div>

        {/* Conversation Length Card */}
        <div className="glass-card p-5 border border-card-border hover:border-violet-500/20 transition-all hover:scale-[1.01] flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 blur-2xl rounded-full pointer-events-none group-hover:bg-violet-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted tracking-wide uppercase">Avg Duration</span>
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-white font-mono">
              {formatDuration(avgDurationSeconds)}
            </div>
            <div className="text-[10px] text-muted mt-1">
              Active conversation talk duration time
            </div>
          </div>
        </div>

        {/* Media Recording Rate Card */}
        <div className="glass-card p-5 border border-card-border hover:border-amber-500/20 transition-all hover:scale-[1.01] flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 blur-2xl rounded-full pointer-events-none group-hover:bg-amber-500/10 transition-all" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted tracking-wide uppercase">Recording Rate</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-white font-mono">{recordingRate}%</div>
            <div className="text-[10px] text-muted mt-1 flex items-center gap-1">
              <span>{metrics.recordingSuccessCount} / {metrics.completedSessions} successful uploads</span>
            </div>
          </div>
        </div>
      </div>

      {/* Central Columns: Real-Time Waiting Queue and Copilot Semantic Success */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Left Side: Real-Time Queue Monitor */}
        <div className="lg:col-span-3 glass-card p-6 border border-card-border flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Live Incoming Queues</h2>
            </div>
            <span className="text-xs text-muted font-mono bg-card px-2.5 py-1 border border-card-border rounded-md">
              {waitingQueue.length} customers waiting
            </span>
          </div>

          <div className="divide-y divide-card-border overflow-hidden rounded-xl border border-card-border bg-card/40">
            {waitingQueue.map((customer) => (
              <div key={customer.id} className="flex items-center justify-between p-3.5 hover:bg-card/70 transition-all">
                <div className="flex items-center gap-3">
                  <div className={`text-xs px-2 py-1 rounded font-bold uppercase ${customer.channel === 'Video' ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-violet-500/20 text-violet-400 border border-violet-500/30'}`}>
                    {customer.channel}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{customer.name}</div>
                    <div className="text-[11px] text-muted mt-0.5">{customer.plan}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono text-amber-400 font-semibold">{customer.waitTime}</div>
                  <div className="text-[10px] text-muted mt-0.5">Queue Hold Time</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Copilot Semantic Success Coverage Rate */}
        <div className="lg:col-span-2 glass-card p-6 border border-card-border flex flex-col space-y-6">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              AI Copilot Semantic Success
            </h2>
            <p className="text-[11px] text-muted mt-1">
              RAG Copilot transcription coverage and auto-summary SLA rates
            </p>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-around">
            {/* STT Coverage bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-muted">Speech-to-Text Coverage</span>
                <span className="text-cyan-400 font-bold font-mono">{transcriptCoverageRate}%</span>
              </div>
              <div className="w-full bg-card h-2.5 rounded-full overflow-hidden border border-card-border">
                <div 
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${transcriptCoverageRate}%` }} 
                />
              </div>
              <div className="flex justify-between text-[9px] text-muted-foreground font-mono">
                <span>0.0%</span>
                <span>{metrics.transcriptCoverageCount} calls covered</span>
                <span>100.0%</span>
              </div>
            </div>

            {/* AI Summary Rate bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-muted">Summary Generation Success</span>
                <span className="text-cyan-400 font-bold font-mono">{summaryGenRate}%</span>
              </div>
              <div className="w-full bg-card h-2.5 rounded-full overflow-hidden border border-card-border">
                <div 
                  className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${summaryGenRate}%` }} 
                />
              </div>
              <div className="flex justify-between text-[9px] text-muted-foreground font-mono">
                <span>0.0%</span>
                <span>{metrics.summaryGenerationCount} summaries written</span>
                <span>100.0%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sandbox Simulated Operator Panel */}
      <div className="glass-card p-5 border border-amber-500/20 bg-amber-500/5 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Local Workspace Simulation Board
          </div>
          <p className="text-xs text-muted max-w-xl">
            Continuous local development validator. Click to simulate a completed customer call, incrementing session records, MP4 file uploads, STT coverages, and LLM summaries.
          </p>
        </div>

        <button
          onClick={handleSimulateCall}
          className="btn-glow px-6 py-2.5 text-xs bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shrink-0 self-start md:self-auto flex items-center gap-2 border-none"
        >
          <Phone className="w-3.5 h-3.5 fill-current animate-pulse" />
          Simulate Call Data Stream
        </button>
      </div>
    </div>
  );
}
