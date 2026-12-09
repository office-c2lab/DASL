import { MINIMUM_LINKAGE_GROUP_SIZE } from '../pages/student/missions/linkage/missionLinkagePrivacy.js';

export function getMissionAssistantScope(context) {
  return JSON.stringify([
    context.studentId,
    context.missionId,
    context.stage,
    context.datasets
      .map(dataset => [dataset.id, dataset.versionId ?? '', dataset.fingerprint ?? ''])
      .sort(([a], [b]) => a.localeCompare(b)),
  ]);
}

export function getMissionAssistantQuestions(context) {
  if (context.stage === 'submission')
    return [
      '대시보드의 주요 분석 결과를 설명해 줘.',
      '분석 결과를 바탕으로 시사점을 정리해 줘.',
      '작성한 보고서 내용을 검토해 줘.',
    ];
  return context.stage === 'linkage'
    ? [
        '연결 기준은 어떻게 정하면 좋을까요?',
        '집계 방법을 선택하는 기준이 궁금해요',
        '표시 제한은 왜 생기나요?',
      ]
    : [
        '선택한 데이터의 구조를 알려줘',
        '어떤 분석부터 시작하면 좋을까요?',
        '분석 결과를 해석할 때 주의할 점은 무엇인가요?',
      ];
}

export function buildMissionAssistantAnswer(context, question) {
  const datasets = context.datasets ?? [];
  if (context.stage === 'submission') {
    if (!datasets.length)
      return '시각화 및 대시보드 단계에서 대시보드를 저장한 뒤 보고서를 작성해 주세요. 저장된 대시보드와 분석 결과를 참조하여 보고서 작성을 도와드릴게요.';
    if (/검토|작성한|다듬/.test(question))
      return context.report?.interpretation?.trim() || context.report?.implications?.trim()
        ? '작성한 보고서에서 분석 결과와 해석이 구분되어 있는지 확인해 보세요. 수치를 인용할 때는 기준 시점과 단위를 함께 적고, 관찰된 차이를 원인으로 단정하지 않도록 검토해 주세요. 표시 제한된 값은 추정하여 기입하지 마세요. 이 답변은 실습용 목업 검토입니다.'
        : '먼저 분석 결과 해석과 주요 시사점을 작성해 주세요. 작성된 내용을 기준으로 보고서 검토를 도와드릴게요.';
    if (/시사점|활용/.test(question))
      return '확인한 결과가 어떤 의사결정에 도움이 되는지 작성해 보세요. 비교가 필요한 항목, 추가로 확인할 데이터, 활용 방향을 구분하면 시사점이 명확해집니다. 구체적인 수치와 결론은 실제 대시보드를 근거로 작성해 주세요.';
    return `저장된 대시보드에는 다음 분석 결과가 포함되어 있어요.\n\n${datasets.map(dataset => `• ${dataset.name}: ${dataset.rowCount.toLocaleString('ko-KR')}행 · ${dataset.columnCount}열`).join('\n')}\n\n각 차트에서 확인한 특징과 비교 기준을 정리해 보세요. 실습용 목업 응답이므로 실제 수치와 의미는 대시보드에서 확인해 주세요.`;
  }
  if (!datasets.length)
    return '아직 실습 대상 데이터셋이 선택되지 않았어요. 상단 카드에서 사용할 데이터를 선택한 뒤 질문해 주세요. 미리보기 드롭다운은 실습 대상 선택과 별도로 동작해요.';
  const structure = datasets
    .map(
      dataset =>
        `• ${dataset.name}: ${dataset.rowCount.toLocaleString('ko-KR')}행 · ${dataset.columnCount}열`
    )
    .join('\n');
  if (/표시|억제|소규모|민감|식별|보안/.test(question))
    return `최소 집계 기준은 ${MINIMUM_LINKAGE_GROUP_SIZE}건이에요. 기준보다 작은 집계와 관련 셀은 ‘표시 제한’으로 남겨야 해요.\n\n집계 범위를 넓히거나 다른 지표를 검토해 보세요. 개인 식별 컬럼을 직접 연결하거나 표시 제한 값을 복원해서 사용하면 안 돼요.`;
  if (/구조|몇.*행|몇.*열|데이터셋|선택한 데이터/.test(question))
    return `현재 실습 대상으로 선택한 데이터는 다음과 같아요.\n\n${structure}\n\n미리보기에서 보고 있는 데이터와 실제 실습 대상이 같은지 확인해 주세요.`;
  if (context.stage === 'linkage' && /기준|연결|연계/.test(question)) {
    const common = datasets[0].columns.filter(
      column =>
        /지역|구역|연도|년도|분류|유형/.test(column) &&
        datasets.every(dataset => dataset.columns.includes(column))
    );
    return `${common.length ? `선택한 데이터에 공통으로 있는 ${common.join(' · ')} 컬럼부터 확인해 보세요.` : '각 데이터셋에서 같은 정보를 나타내는 컬럼을 찾아보세요.'}\n\n컬럼 이름뿐 아니라 의미·유형·단위·기준 시점이 같은지 확인해야 해요. 여러 연결 기준을 추가하면 공통 조건을 모두 만족하는 그룹끼리 연결돼요.\n\n${datasets.length === 1 ? '데이터셋이 하나라면 연계 생략을 선택해 단독 분석으로 이어갈 수 있어요.' : '기준 데이터를 모두 유지하려면 ‘기준 데이터 유지’, 공통 그룹만 비교하려면 ‘일치하는 데이터만 사용’을 검토해 보세요.'}`;
  }
  if (/집계|계산|합계|평균|개수/.test(question))
    return '전체 행의 개수는 COUNT, 서로 다른 값의 개수는 COUNT DISTINCT를 사용해요. 숫자의 총량은 SUM, 평균 수준은 AVG, 범위는 MIN·MAX로 확인할 수 있어요.\n\n연도는 합계로 해석하기 어렵고, 비율의 단순 합계나 평균은 왜곡될 수 있어요. 집계하려는 컬럼의 의미와 단위에 맞는 계산 방법을 선택해 보세요.';
  if (/해석|주의|결과|차이|원인/.test(question))
    return '분석 결과를 해석할 때는 데이터의 기준 시점·단위·집계 범위를 함께 확인해 주세요. 결측값과 표시 제한이 있는 부분은 계산과 비교에서 구분해야 해요.\n\n평균만으로 모든 지역의 상황을 설명하거나, 관찰된 차이를 곧바로 원인으로 단정하지 않도록 주의하세요. 목업 답변은 실제 분석 결과를 대신하지 않아요.';
  if (context.stage === 'analysis' || /분석|시작|통계/.test(question))
    return `먼저 분석 대상과 숫자 컬럼을 확인해 보세요.\n\n${structure}\n\n‘분석 설정’에서 컬럼을 선택하고 기초 통계를 실행하면 유효 값·결측값·표시 제한·최솟값·최댓값·평균을 확인할 수 있어요. 실제 수치는 ‘분석 결과’에서 확인해 주세요.`;
  return '실습용 목업 안내를 제공하고 있어요. 연결 기준, 집계 함수, 기초 통계, 결과 해석 또는 표시 제한에 대해 질문해 보세요. 선택한 데이터나 작업 조건은 대화만으로 변경되지 않아요.';
}

export async function createMissionAssistantMockAnswer(context, question) {
  await new Promise(resolve => setTimeout(resolve, 350));
  return buildMissionAssistantAnswer(context, question);
}
