import { useText } from '@/ui/components/Language';
import type { Result, Timing } from '@/Types/sandbox.types';

export const formatTime = (time: number) =>
  time >= 1000
    ? (time / 1000).toFixed(2) + ' s'
    : (time < 10 ? time.toFixed(1) : Math.round(time)) + ' ms';
export const Timings = ({ result, history }: { result: Result; history: Timing[] }) => {
  const t = useText();
  const times = history.map((item) => item.duration);
  const max = Math.max(...times);
  const share = result.duration ? result.headersTime / result.duration : 0;
  const average = times.reduce((a, b) => a + b, 0) / times.length;
  return (
    <div className="timings">
      <div className="timingTotal">
        {t('Total')} <strong>{formatTime(result.duration)}</strong>
      </div>
      <svg className="split" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100" height="4" fill="var(--green)" />
        <rect width={share * 100} height="4" fill="var(--panel-accent)" />
      </svg>
      <dl>
        <dt>{t('Time to headers')}</dt>
        <dd>{formatTime(result.headersTime)}</dd>
        <dt>{t('Read body')}</dt>
        <dd>{formatTime(result.duration - result.headersTime)}</dd>
      </dl>
      {times.length > 1 && (
        <div className="recent">
          <div className="timingTotal">
            {t('Average of last {count}', { count: times.length })}
            <strong>{formatTime(average)}</strong>
          </div>
          <div className="history">
            {history.map((item) => {
              const width = max ? (item.duration / max) * 100 : 0;
              return (
                <div key={item.id}>
                  <span>#{item.id}</span>
                  <svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true">
                    <rect width={width} height="5" fill="currentColor" />
                  </svg>
                  <span data-code={String(item.status)[0]}>{item.status}</span>
                  <span>{formatTime(item.duration)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
