import {
  BadgePercent,
  Clock3,
  Eye,
  FileText,
  MousePointerClick,
  Phone,
  Send,
  Smartphone,
  Target,
  Timer,
  UserRound,
  UsersRound
} from 'lucide-react';
import {AnalyticsCharts} from '@/components/admin/analytics-charts';
import {formatDuration} from '@/components/admin/format';
import {PageHeader} from '@/components/admin/page-header';
import {StatCard} from '@/components/admin/stat-card';
import {requireAdminSession} from '@/server/admin/auth';
import {parseAdminDateRange, type AdminSearchParams} from '@/server/admin/date-range';
import {getTrackingDashboardData} from '@/server/tracking/repository';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({searchParams}: {searchParams: Promise<AdminSearchParams>}) {
  await requireAdminSession();
  const range = parseAdminDateRange(await searchParams);
  const data = await getTrackingDashboardData({from: range.from, to: range.to});
  const {summary} = data;
  const number = new Intl.NumberFormat('en-GB');
  function channelDetail(type: keyof typeof summary.unique) {
    const total = summary.contactsByType[type];
    const unique = summary.unique[type];
    if (type === 'form_submit') return `${unique} sessions`;
    const repeats = total - unique;
    const percent = total ? (100 * repeats / total).toFixed(1) : '0';
    return `${unique} sessions · ${repeats} repeats (${percent}%)`;
  }
  const generatedAt = new Date().toISOString();

  return (
    <>
      <PageHeader eyebrow={range.label} title="Traffic overview" description="Live first-party acquisition, engagement and contact performance." range={range} basePath="/admin" generatedAt={generatedAt} />

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Unique visitors" value={number.format(summary.uniqueVisitors)} icon={UserRound} tone="blue" />
        <StatCard label="Total sessions" value={number.format(summary.totalSessions)} icon={UsersRound} />
        <StatCard label="Google Ads sessions" value={number.format(summary.googleAdsSessions)} icon={Target} tone="violet" />
        <StatCard label="Conversion rate" value={`${summary.conversionRate.toFixed(1)}%`} detail={`${number.format(summary.convertedSessions)} contacted sessions`} icon={BadgePercent} tone="emerald" />
        <StatCard label="Average duration" value={formatDuration(summary.averageSessionDurationMs)} icon={Clock3} />
        <StatCard label="Average active time" value={formatDuration(summary.averageActiveDurationMs)} icon={Timer} tone="blue" />
        <StatCard label="Page views" value={number.format(summary.totalPageViews)} icon={Eye} tone="violet" />
        <StatCard label="Contact interactions" value={number.format(summary.contactInteractions)} icon={MousePointerClick} tone="emerald" />
      </section>

      <AnalyticsCharts points={data.trend.points} bucketSize={data.trend.bucketSize} sources={data.sources} contacts={data.contacts} />

      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div><h2 className="text-base font-semibold text-white">Contact channels</h2><p className="mt-1 text-xs text-slate-500">Successful requests and direct contact clicks from tracked sessions.</p></div>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
          <StatCard label="Form submissions" value={number.format(summary.contactsByType.form_submit)} detail={channelDetail('form_submit')} icon={FileText} tone="emerald" />
          <StatCard label="Phone clicks" value={number.format(summary.contactsByType.phone_click)} detail={channelDetail('phone_click')} icon={Phone} />
          <StatCard label="Telegram clicks" value={number.format(summary.contactsByType.telegram_click)} detail={channelDetail('telegram_click')} icon={Send} tone="blue" />
          <StatCard label="Viber clicks" value={number.format(summary.contactsByType.viber_click)} detail={channelDetail('viber_click')} icon={Smartphone} tone="violet" />
          <StatCard label="WhatsApp clicks" value={number.format(summary.contactsByType.whatsapp_click)} detail={channelDetail('whatsapp_click')} icon={Smartphone} tone="emerald" />
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Saved leads" value={data.saved} detail={`${data.unlinked} without session · by submission date`} icon={FileText} />
        <StatCard label="Multi-channel sessions" value={data.multiChannel} detail="Two or more contact types" icon={Target} />
        <StatCard label="Median active time" value={formatDuration(summary.median)} detail={`${summary.noViews} sessions without page views`} icon={Timer} />
        <StatCard label="Suspected automation" value={summary.suspected} detail={`New agent flags · ${summary.repeatIds} additional visits with reused GCLID`} icon={Eye} />
      </section>
      <section className="mt-6">
        <h2 className="text-base font-semibold text-white">Converted sessions by source</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {data.sources.map(source => (
            <StatCard key={source.name} label={source.name} icon={Target}
              value={`${source.converted} / ${source.value}`}
              detail={`${(100 * source.converted / source.value).toFixed(1)}% of sessions`} />
          ))}
        </div>
      </section>
    </>
  );
}
