export function isWideMissionPage(pathname) {
  return /^\/student\/missions\/[^/]+\/(profiling|governance|preprocessing|analysis|visualization|submission)(?:\/|$)/.test(
    pathname
  );
}
