// 进度：最高根数、自动校准的延迟。走抖音云存档，读档前的操作先留在内存里再合并。
import { createCloudProgress } from './cloud-progress.js';
export function createProgress(onRestore) {
  const d = {}; const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
  const cloud = createCloudProgress(() => d, (r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('存档格式不对');
    d.best = Math.max(num(r.best), num(d.best)); if (d.cal === undefined && Number.isFinite(r.cal)) d.cal = r.cal;
    onRestore();
  });
  return { start: cloud.start, get: (k) => (d[k] === undefined ? null : typeof d[k] === 'object' ? JSON.parse(JSON.stringify(d[k])) : d[k]), set(k, v) { d[k] = typeof v === 'object' && v ? JSON.parse(JSON.stringify(v)) : v; cloud.changed(); } };
}
