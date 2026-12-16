export function isProfessorSubmissionPage(pathname) {
  return /^\/professor\/students\/progress\/(?!missions\/)[^/]+\/[^/]+\/?$/.test(pathname);
}

export function isWideMissionPage(pathname) {
  return (
    /^\/student\/missions\/[^/]+\/(profiling|governance|preprocessing|analysis|visualization|submission)(?:\/|$)/.test(
      pathname
    ) ||
    /^\/student\/results\/[^/]+\/rounds\/[^/]+\/?$/.test(pathname) ||
    isProfessorSubmissionPage(pathname)
  );
}

export function getPageWidthClass(pathname, fullWidth = false) {
  if (fullWidth || isWideMissionPage(pathname)) return 'max-w-none';
  return 'max-w-6xl';
}
