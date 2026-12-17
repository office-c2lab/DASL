export function getApiErrorMessage(error, fallback = '요청을 처리하지 못했습니다.') {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return '입력한 내용과 파일 형식을 확인해 주세요.';
  if (error.code === 'ECONNABORTED') return '서버 응답이 지연되고 있습니다. 다시 시도해 주세요.';
  if (error.isAxiosError && !error.response)
    return '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
  if (!error.isAxiosError && error.message) return error.message;
  return fallback;
}
