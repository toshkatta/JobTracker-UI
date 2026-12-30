// iPhones and iPads match too: their keyboards also have a ⌘ key.
export function hasCommandKey() {
  return navigator.userAgent.includes('Mac');
}
