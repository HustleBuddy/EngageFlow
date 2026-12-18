/**
 * Customer Context Information Card.
 *
 * Displays active customer profile data, channel entry points,
 * compliance consent parameters, and an interaction log timeline.
 */

import type { EngagementSession } from '@/app/store';
import { User, Mail, Globe, Shield, Clock, Award } from 'lucide-react';

type CustomerContextCardProps = {
  readonly session: EngagementSession;
};

export function CustomerContextCard({ session }: CustomerContextCardProps) {
  // Safe mock emails and tiers matching demo requirements
  const getCustomerMockMeta = (customerId: string) => {
    switch (customerId) {
      case 'cust-1092':
        return {
          email: 'sarah.jenkins@gmail.com',
          tier: 'GOLD FAMILY MEMBER',
          statusColor: 'text-warning bg-warning/10 border-warning/20',
          timeline: [
            { event: 'Opened Campaign Email (Promotions)', time: '2 hours ago' },
            { event: 'Initiated Live Video Widget session', time: '10 mins ago' },
            { event: 'AI Pre-triage Intake Completed', time: '9 mins ago' },
            { event: 'Accepted Copilot Audit Consent', time: '9 mins ago' },
          ],
        };
      default:
        return {
          email: 'elena.rostova@travelers.ru',
          tier: 'STANDARD MEMBER',
          statusColor: 'text-info bg-info/10 border-info/20',
          timeline: [
            { event: 'Browsed Travel Rider Help Pages', time: '1 hour ago' },
            { event: 'Requested Live Agent Assistance', time: '12 mins ago' },
            { event: 'Intake Consent Verified', time: '12 mins ago' },
          ],
        };
    }
  };

  const meta = getCustomerMockMeta(session.customerId);

  return (
    <div className="glass-card p-5 border border-card-border space-y-5 min-w-0">
      {/* Header Profile Section */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary border border-primary/20">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white leading-tight truncate">
              {session.customerName}
            </h3>
            <p className="text-xs text-muted flex items-center gap-1 mt-0.5 min-w-0" title={meta.email}>
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{meta.email}</span>
            </p>
          </div>
        </div>
        <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold tracking-wider rounded-md border ${meta.statusColor}`}>
          <Award className="w-3.5 h-3.5" />
          {meta.tier}
        </span>
      </div>

      <hr className="border-card-border" />

      {/* Structured Session Metadata Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-semibold text-muted tracking-wider uppercase block">
            Verification Channel
          </span>
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-primary" />
            {session.channel.replace('_', ' ')}
          </span>
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-semibold text-muted tracking-wider uppercase block">
            Compliance Consent
          </span>
          <span className="text-xs font-semibold text-success flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-success" />
            {session.consentGranted ? 'VERIFIED GRANTED' : 'PENDING'}
          </span>
        </div>
      </div>

      <hr className="border-card-border" />

      {/* Interaction Timeline */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold tracking-wider text-muted uppercase flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          Customer Timeline Journey
        </h4>
        <div className="space-y-3 pl-2.5 border-l-2 border-card-border">
          {meta.timeline.map((item, idx) => (
            <div key={idx} className="relative space-y-0.5">
              {/* Dot marker */}
              <div className="absolute -left-[15px] top-1.5 w-2 h-2 rounded-full bg-primary/75 border border-background shadow-glow" />
              <p className="text-xs font-medium text-white/90 bg-transparent pl-1.5">
                {item.event}
              </p>
              <span className="text-[10px] text-muted-foreground pl-1.5 block">
                {item.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
