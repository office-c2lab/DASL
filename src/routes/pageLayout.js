export function isWideMissionPage(pathname) {
  return /^\/student\/missions\/[^/]+\/(profiling|governance|preprocessing|linkage\/settings|analysis|visualization|submission)(?:\/|$)/.test(
    pathname
  );
}
