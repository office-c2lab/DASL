export function isProfessorSubmissionPage(pathname) {
  return /^\/professor\/students\/progress\/[^/]+\/[^/]+\/?$/.test(pathname);
}

export function isWideMissionPage(pathname) {
  return (
    /^\/student\/missions\/[^/]+\/(profiling|governance|preprocessing|analysis|visualization|submission)(?:\/|$)/.test(
      pathname
    ) || isProfessorSubmissionPage(pathname)
  );
}
