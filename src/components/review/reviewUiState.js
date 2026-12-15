export function getReviewMode({ registered, editing = false }) {
  return registered ? (editing ? 'edit' : 'view') : 'create';
}

export function getReviewTriggerLabel({ completed, started, readOnly, initialLabel = '검토하기' }) {
  return completed || readOnly ? '검토 결과 확인' : started ? '이어서 검토하기' : initialLabel;
}

export function getReviewSubmitLabel(mode, kind = 'review') {
  if (mode === 'create' && kind === 'feedback') return '검토 완료';
  return mode === 'view' ? '검토 결과 수정' : mode === 'edit' ? '수정 사항 저장' : '검토 결과 등록';
}
