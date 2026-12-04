export function getReviewMode({ registered, editing = false }) {
  return registered ? (editing ? 'edit' : 'view') : 'create';
}

export function getReviewTriggerLabel({ completed, started, readOnly, initialLabel = '검토하기' }) {
  return completed || readOnly ? '검토 결과 확인' : started ? '이어서 검토하기' : initialLabel;
}

export function getReviewSubmitLabel(mode) {
  return mode === 'view' ? '검토 결과 수정' : mode === 'edit' ? '수정 사항 저장' : '검토 결과 등록';
}
