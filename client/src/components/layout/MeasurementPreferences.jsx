import { useEffect, useState } from 'react';
import api from '../../services/api';
import { configurePurchaseTracking, currentMeasurementPreference, setMeasurementPreference } from '../../services/purchaseTracking';

export default function MeasurementPreferences() {
  const [available, setAvailable] = useState(false);
  const [preference, setPreference] = useState(currentMeasurementPreference);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/storefront/purchase-tracking', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      configurePurchaseTracking(data);
      setAvailable(Boolean(data.google || data.meta));
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  if (!available) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" aria-label="Ad measurement preferences">
      <span>Allow ad measurement?</span>
      {[['Allow', 'allowed'], ['Decline', 'declined']].map(([label, choice]) => (
        <button key={choice} type="button" aria-pressed={preference === choice}
          className="rounded border border-white/20 px-2 py-1 hover:bg-white/10 aria-pressed:bg-white/20"
          onClick={() => { setMeasurementPreference(choice === 'allowed'); setPreference(choice); }}>{label}</button>
      ))}
    </div>
  );
}
