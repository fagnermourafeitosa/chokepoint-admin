import type { ReactNode } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Overview } from './api';
import { Sparkline } from './TrafficChart';
const count = new Intl.NumberFormat('en-US');
function comparison(value: number | null) {
  return value === null
    ? 'No comparison available'
    : `${value > 0 ? '+' : ''}${value.toFixed(1)}% vs yesterday at this time`;
}
// Admin 070: a card opens its screen only for a person who can open it; for a member (no
// can_view) it is the same card, not a button, and shows no arrow.
function MetricCard({ className, open, children }: { className: string; open?: () => void; children: ReactNode }) {
  return open ? <button className={className} onClick={open}>{children}</button> : <section className={className}>{children}</section>;
}
export function OverviewMetrics({ data, full }: { data: Overview; full: boolean }) {
  const navigate = useNavigate();
  const arrow = full ? <ArrowRight size={14} aria-hidden="true" /> : null;
  // Sparklines describe the same UTC-today interval as the numbers beside them.
  const today = data.traffic.buckets.filter(
    (b) => new Date(b.from).getTime() >= new Date(data.today.from).getTime(),
  );
  const deniedPath = `/investigate?${new URLSearchParams({ view: 'decisions', result: 'deny', from: data.today.from, to: data.today.to })}`;
  // Backend 057: present only while an agent is in Report-only; its calls ran.
  const reportOnly = data.report_only;
  const wouldDenyPath = `/investigate?${new URLSearchParams({ view: 'decisions', result: 'would_deny', from: data.today.from, to: data.today.to })}`;
  return (
    <div className="overview-metrics" data-report-only={reportOnly ? '' : undefined}>
      <section className="overview-metric">
        <span>Calls today</span>
        <strong>{count.format(data.today.total)}</strong>
        <small>
          {data.denied_share === null
            ? 'No recorded calls'
            : `${data.denied_share.toFixed(1)}% denied`}{' '}
          · {comparison(data.total_change_percent)}
        </small>
        <Sparkline values={today.map((b) => b.allowed + b.denied + (b.would_deny ?? 0))} />
      </section>
      <MetricCard
        className="overview-metric overview-metric--denied"
        open={full ? () => navigate(deniedPath) : undefined}
      >
        <span>Denied today</span>
        <strong>{count.format(data.today.denied)}</strong>
        <small>
          {count.format(data.yesterday_same_time.denied)} yesterday at this time
          {reportOnly ? ' · blocked calls only' : ''}{' '}
          {arrow}
        </small>
        <Sparkline denied values={today.map((b) => b.denied)} />
      </MetricCard>
      {reportOnly ? (
        <MetricCard className="overview-metric overview-metric--report-only" open={full ? () => navigate(wouldDenyPath) : undefined}>
          <span><Eye size={13} aria-hidden="true" /> Report-only</span>
          <strong>
            {count.format(reportOnly.agents)} <em>{reportOnly.agents === 1 ? 'agent' : 'agents'}</em>
          </strong>
          <small>
            {count.format(reportOnly.would_deny_today)} {reportOnly.would_deny_today === 1 ? 'call' : 'calls'} would be denied today{' '}
            {arrow}
          </small>
        </MetricCard>
      ) : null}
      <MetricCard
        className="overview-metric"
        open={full ? () => navigate('/access/integrations?review=tools') : undefined}
      >
        <span>Tools reviewed</span>
        <strong>
          {count.format(data.tools.reviewed)} <em>of {count.format(data.tools.total)}</em>
        </strong>
        <meter
          value={data.tools.reviewed}
          max={Math.max(1, data.tools.total)}
          aria-label={`${data.tools.reviewed} of ${data.tools.total} tools reviewed`}
        />
        <small>
          {data.tools.needs_review
            ? `${data.tools.needs_review} ${data.tools.needs_review === 1 ? 'tool needs' : 'tools need'} review`
            : 'All current tools reviewed'}
          {arrow}
        </small>
      </MetricCard>
    </div>
  );
}
