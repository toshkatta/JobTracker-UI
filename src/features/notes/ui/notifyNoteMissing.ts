import { notify } from '@/shared/ui/notify.ts';

export function notifyNoteMissing() {
  notify.info('That note no longer exists.');
}
