export function isWideMissionPage(pathname) {
  return /^\/student\/missions\/[^/]+\/(profiling|governance|preprocessing|linkage|analysis|visualization|submission)(?:\/|$)/.test(
    pathname
  );
}
