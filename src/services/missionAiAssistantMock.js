export function getMissionAssistantScope(context) {
  return JSON.stringify([
    context.studentId,
    context.missionId,
    context.stage,
    context.datasets
      .map(dataset => [dataset.id, dataset.versionId ?? '', dataset.fingerprint ?? ''])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  ]);
}

export const missionAssistantStageGuides = {
  profiling: {
    title: '데이터 품질을 함께 살펴볼게요.',
    description: '결측값, 이상값, 데이터 분포를 확인하고 품질 검토 기준을 정리할 수 있어요.',
    questions: [
      '데이터 품질 검토는 어떤 순서로 진행하나요?',
      '결측값과 이상값은 어떻게 판단하나요?',
      '데이터 분포를 확인할 때 무엇을 봐야 하나요?',
    ],
    answer:
      '프로파일링을 실행한 뒤 결측값, 중복값, 이상값과 컬럼별 분포를 확인해 보세요. 데이터의 의미와 분석 목적을 근거로 품질을 판단하고, 실제 결과를 확인하여 데이터 품질 검토에 기록해 주세요.',
  },
  governance: {
    title: '보안 및 거버넌스 판단을 도와드릴게요.',
    description:
      '컬럼의 식별 가능성과 민감도를 살펴보고 데이터 활용 범위와 판단 근거를 정리할 수 있어요.',
    questions: [
      '개인 식별 가능성이 있는 컬럼은 어떻게 구분하나요?',
      '민감도와 허용 활용 범위는 어떻게 판단하나요?',
      '보안 및 거버넌스 검토 근거는 어떻게 작성하나요?',
    ],
    answer:
      '컬럼별 식별 가능성과 민감도를 분류하고, 다른 컬럼과 결합했을 때 개인을 식별할 수 있는지도 확인해 보세요. 실습에서 제공한 보안 기준과 데이터 활용 목적을 바탕으로 민감도, 허용 활용 범위와 판단 근거를 작성해 주세요. 대화만으로 분류나 검토 결과가 변경되지는 않아요.',
  },
  preprocessing: {
    title: '전처리 방법을 함께 정리해 볼게요.',
    description:
      '결측값 처리, 중복 데이터 처리, 데이터 유형 변경 방법을 살펴보고 적용 전후를 비교할 수 있어요.',
    questions: [
      '전처리 작업은 어떤 순서로 진행하나요?',
      '결측값을 제거할지 대체할지 어떻게 판단하나요?',
      '전처리를 완료하기 전에 무엇을 확인하나요?',
    ],
    answer:
      '품질 검토에서 확인한 내용을 바탕으로 결측값을 제거하거나 대체하고, 중복 데이터를 확인하거나 제거해 보세요. 숫자·문자·날짜 등 데이터 유형도 분석 목적에 맞게 변경할 수 있어요. 적용 전후의 행 수와 값의 변화를 비교하고, 결과를 확인한 뒤 전처리 완료를 눌러 주세요.',
  },
  visualization: {
    title: '시각화와 보고서 작성을 도와드릴게요.',
    description:
      '분석 결과에 맞는 표현 방식을 선택해 대시보드를 구성하고, 결과 해석과 시사점을 정리할 수 있어요.',
    questions: [
      '분석 결과에 맞는 차트는 어떻게 선택하나요?',
      '시각화의 축과 단위는 어떻게 설정하나요?',
      '대시보드 저장 전에 무엇을 확인하나요?',
      '분석 결과를 바탕으로 시사점을 정리해 줘.',
      '작성한 보고서 내용을 검토해 줘.',
    ],
    answer:
      '도구의 분석 결과 목록에서 대시보드에 표시할 결과를 추가해 보세요. 항목 간 비교는 막대 차트, 시간에 따른 변화는 선 차트처럼 분석 목적에 맞는 표현 방식을 선택하세요. 각 카드의 설정에서 축과 분석 값을 확인하고 제목과 단위를 점검한 뒤 대시보드를 저장해 주세요.',
  },
  submission: {
    title: '제출 전 최종 확인을 도와드릴게요.',
    description: '미리보기에서 결과물을 확인하고 제출 전에 점검할 내용을 정리할 수 있어요.',
    questions: [
      '제출 전에 무엇을 확인하나요?',
      '보고서 내용을 수정하려면 어떻게 하나요?',
      '작성한 보고서 내용을 검토해 줘.',
    ],
    answer:
      '미리보기를 스크롤하며 품질 및 보안 판단, 분석 수행 내역, 대시보드, 최종 분석 보고서를 차례로 확인해 보세요. 보고서의 해석이 대시보드와 맞는지도 살펴봐 주세요. 고칠 내용이 있으면 보고서 수정을 눌러 이전 단계에서 수정하고, 확인을 마치면 제출 및 실습 종료를 눌러 주세요.',
  },
};

export function getMissionAssistantDatasetsFromRuns(runs = []) {
  const datasets = new Map();
  for (const run of runs) {
    const source = run.sourceSnapshot;
    if (!source?.datasetId) continue;
    const key = JSON.stringify([source.datasetId, source.versionId, source.fingerprint]);
    datasets.set(key, {
      id: source.datasetId,
      name: source.datasetName ?? run.targetName,
      versionId: source.versionId,
      fingerprint: source.fingerprint,
      columns: source.columns ?? [],
      rowCount: source.preparedRowCount ?? 0,
      columnCount: source.columns?.length ?? 0,
    });
  }
  return [...datasets.values()];
}

export function getMissionAssistantQuestions(context) {
  const guide = missionAssistantStageGuides[context.stage];
  if (guide) return guide.questions;
  return [
    '선택한 데이터의 구조를 알려줘',
    '어떤 분석부터 시작하면 좋을까요?',
    '분석 결과를 해석할 때 주의할 점은 무엇인가요?',
  ];
}

export function buildMissionAssistantAnswer(context, question) {
  const datasets = context.datasets ?? [];
  if (['visualization', 'submission'].includes(context.stage)) {
    if (/검토|작성한|다듬/.test(question))
      return context.report?.interpretation?.trim() || context.report?.implications?.trim()
        ? '작성한 보고서에서 분석 결과와 해석이 구분되어 있는지 확인해 보세요. 수치를 인용할 때는 기준 시점과 단위를 함께 적고, 관찰된 차이를 원인으로 단정하지 않도록 검토해 주세요. 표시 제한된 값은 추정하여 기입하지 마세요.'
        : '먼저 분석 결과 해석과 주요 시사점을 작성해 주세요. 작성된 내용을 기준으로 보고서 검토를 도와드릴게요.';
    if (/시사점/.test(question))
      return '확인한 결과가 어떤 의사결정에 도움이 되는지 작성해 보세요. 비교가 필요한 항목, 추가로 확인할 데이터, 활용 방향을 구분하면 시사점이 명확해집니다. 구체적인 수치와 결론은 실제 대시보드를 근거로 작성해 주세요.';
    if (/해석|분석 결과를 설명/.test(question))
      return '각 차트에서 확인한 특징과 비교 기준을 먼저 정리한 뒤, 그 의미를 분석 결과 해석에 작성해 보세요. 실제 수치는 대시보드에서 확인하고, 관찰된 차이를 원인으로 단정하지 않도록 주의해 주세요.';
  }
  if (!datasets.length)
    return '아직 실습 대상 데이터셋이 선택되지 않았어요. 상단 카드에서 사용할 데이터를 선택한 뒤 질문해 주세요. 미리보기 드롭다운은 실습 대상 선택과 별도로 동작해요.';
  const structure = datasets
    .map(
      dataset =>
        `• ${dataset.name}: ${dataset.rowCount.toLocaleString('ko-KR')}행 · ${dataset.columnCount}열`
    )
    .join('\n');
  if (missionAssistantStageGuides[context.stage])
    return missionAssistantStageGuides[context.stage].answer;
  if (/표시|억제|소규모|민감|식별|보안/.test(question))
    return '데이터 분석에서는 데이터 단위나 민감도 분류에 따른 조회 제한과 최소 집계 건수 제한을 적용하지 않아요. 분석 목적에 맞는 컬럼과 집계 방법을 선택하고 결과의 의미를 확인해 주세요.';
  if (/구조|몇.*행|몇.*열|데이터셋|선택한 데이터/.test(question))
    return `현재 실습 대상으로 선택한 데이터는 다음과 같아요.\n\n${structure}\n\n미리보기에서 보고 있는 데이터와 실제 실습 대상이 같은지 확인해 주세요.`;

  if (/집계|계산|합계|평균|개수/.test(question))
    return '전체 행의 개수는 COUNT, 서로 다른 값의 개수는 COUNT DISTINCT를 사용해요. 숫자의 총량은 SUM, 평균 수준은 AVG, 범위는 MIN·MAX로 확인할 수 있어요.\n\n연도는 합계로 해석하기 어렵고, 비율의 단순 합계나 평균은 왜곡될 수 있어요. 집계하려는 컬럼의 의미와 단위에 맞는 계산 방법을 선택해 보세요.';
  if (/해석|주의|결과|차이|원인/.test(question))
    return '분석 결과를 해석할 때는 데이터의 기준 시점·단위·집계 범위를 함께 확인해 주세요. 결측값과 표시 제한이 있는 부분은 계산과 비교에서 구분해야 해요.\n\n평균만으로 모든 지역의 상황을 설명하거나, 관찰된 차이를 곧바로 원인으로 단정하지 않도록 주의하세요.';
  if (context.stage === 'analysis' || /분석|시작|통계/.test(question))
    return `먼저 분석 대상과 숫자 컬럼을 확인해 보세요.\n\n${structure}\n\n‘분석 설정’에서 컬럼을 선택하고 기초 통계를 실행하면 유효 값·결측값·표시 제한·최솟값·최댓값·평균을 확인할 수 있어요. 실제 수치는 ‘분석 결과’에서 확인해 주세요.`;
  return '분석 조건, 집계 함수, 기초 통계, 결과 해석 또는 표시 제한에 대해 질문해 보세요. 선택한 데이터나 작업 조건은 대화만으로 변경되지 않아요.';
}

export async function createMissionAssistantMockAnswer(context, question) {
  await new Promise(resolve => setTimeout(resolve, 350));
  return buildMissionAssistantAnswer(context, question);
}
