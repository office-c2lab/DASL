import { studentMissionInstructions } from './legacyPracticeInstructions.js';
import { missionDeliverables } from '../pages/student/missions/shared/missionDeliverables.js';

const missionContexts = {
  'regional-living-linkage': {
    background:
      '춘천시는 지역별 생활환경의 차이를 파악하고자 합니다. 데이터 담당자로서 선택한 데이터셋의 품질과 활용 가능 범위를 검토하고, 지역별 지표를 분석하여 생활환경의 특성과 개선 방향을 설명합니다.',
    department: '데이터정책과',
    goals: [
      '선택한 데이터셋의 구조 및 품질 문제 파악',
      '데이터 민감도 분류 및 활용 가능 범위 판단',
      '지역별 인구·교통량·시설 집계 지표 분석 및 비교',
      '분석 결과 시각화와 지역별 생활환경 검토 방향 제안',
    ],
  },
  'chuncheon-population': {
    background:
      '춘천시는 지역별 인구 변화와 생활 여건의 차이를 파악하여 균형 있는 지역 정책을 마련하고자 합니다. 데이터 담당자로서 인구 데이터의 품질과 보안성을 검토하고 지역 간 격차를 분석하여 정책 개선 방향을 제안합니다.',
    department: '인구정책과',
    goals: [
      '인구 데이터의 구조 및 품질 문제 파악',
      '데이터 민감도 분류 및 활용 가능 범위 판단',
      '지역별 인구 변화 추이와 지역 간 격차 분석',
      '분석 결과 시각화 및 정책 개선 방향 도출',
    ],
  },
  'public-facilities': {
    backgroundHighlights: ['시설 분포와 지역 간 격차', '품질과 보안성을 검토', '분석 결과를 보고'],
    background:
      '춘천시는 지역별 공공시설 이용 환경을 개선하기 위해 시설 분포와 지역 간 격차를 파악하고자 합니다. 데이터 담당자로서 데이터의 품질과 보안성을 검토하고 분석 결과를 보고해야 합니다.',
    department: '데이터정책과',
    goals: [
      '공공시설 데이터의 구조 및 품질 문제 파악',
      '데이터 민감도 분류 및 활용 가능 범위 판단',
      '지역별 공공시설 분포 및 인구 대비 시설 현황 분석',
      '분석 결과 시각화 및 개선 방안 도출',
    ],
  },
  'traffic-safety': {
    background:
      '춘천시는 지역별 교통사고 특성과 위험 요인을 파악하여 안전한 교통 환경을 조성하고자 합니다. 데이터 담당자로서 교통안전 데이터의 품질과 보안성을 검토하고 지역별 분석 결과를 바탕으로 개선 방안을 제안합니다.',
    department: '교통정책과',
    goals: [
      '교통안전 데이터의 구조 및 품질 문제 파악',
      '데이터 민감도 분류 및 활용 가능 범위 판단',
      '지역별 교통사고 현황 및 주요 위험 요인 분석',
      '분석 결과 시각화 및 안전 개선 방안 도출',
    ],
  },
  'welfare-demand': {
    background:
      '춘천시는 지역별 고령 인구와 복지시설 현황을 파악하여 복지 자원의 배분 방향을 검토하고자 합니다. 데이터 담당자로서 인구 구조와 시설 이용 정원을 비교하고 지역별 복지 수요를 설명해야 합니다.',
    department: '복지정책과',
    goals: [
      '인구·복지시설 데이터의 품질과 분석 기준 확인',
      '데이터 민감도 및 활용 가능 범위 판단',
      '지역별 고령 인구 비중과 복지시설 현황 비교',
      '분석 결과 시각화 및 복지 자원 검토 방향 제안',
    ],
  },
  'regional-consumption': {
    background:
      '춘천시는 지역별 소비 패턴과 업종 구성을 파악하여 상권의 특성을 이해하고자 합니다. 데이터 담당자로서 집계 기준과 보안성을 확인하고 인구 규모를 고려한 소비 현황을 분석해야 합니다.',
    department: '경제정책과',
    goals: [
      '소비 집계 데이터의 구조와 품질 점검',
      '집계 데이터의 민감도 및 활용 제한 확인',
      '지역별 업종 구성과 소비 건수 비교',
      '상권 특성 시각화 및 주요 시사점 도출',
    ],
  },
  'living-environment': {
    background:
      '춘천시는 지역별 생활폐기물 발생 현황을 비교하여 환경 관리 정책의 검토 자료를 마련하고자 합니다. 데이터 담당자로서 발생량의 단위와 기준 시점을 확인하고 지역별 특성을 분석해야 합니다.',
    department: '자원순환과',
    goals: [
      '폐기물 데이터의 단위·기준 시점 및 품질 확인',
      '데이터의 활용 가능 범위와 분석 한계 판단',
      '지역별 폐기물 발생량 및 지역 특성 비교',
      '분석 결과 시각화 및 환경 관리 방향 제안',
    ],
  },
};

export function getLegacyPracticeOverview(mission) {
  const defaults = {
    institution: '춘천시청',
    role: '데이터 분석 담당자',
    background:
      '데이터 분석 담당자로서 데이터의 품질과 보안성을 검토하고, 분석 과정과 결과를 보고합니다.',
    department: '데이터정책과',
    goals: [
      '활용 데이터의 구조 및 품질 문제 파악',
      '데이터 민감도 분류 및 활용 가능 범위 판단',
      '미션 목적에 맞는 데이터 전처리·분석 수행',
      '분석 결과 시각화 및 개선 방안 도출',
    ],
    ...missionContexts[mission.id],
    instructions: (() => {
      const instructions = studentMissionInstructions[mission.id];
      return instructions
        ? [
            instructions[0],
            {
              title: '데이터 보안성 판단',
              description:
                '데이터의 민감도를 분류하고 보안 정책에 따라 활용 가능한 범위를 판단하세요.',
            },
            ...instructions.slice(1),
          ]
        : [
            {
              title: '데이터 품질 검토',
              description: '선택한 데이터의 구조, 결측값과 중복 여부를 확인하세요.',
            },
            {
              title: '데이터 보안성 판단',
              description: '데이터의 민감도를 분류하고 활용 가능한 범위를 판단하세요.',
            },
            {
              title: '데이터 전처리 및 분석',
              description:
                '미션 목적에 맞는 전처리와 데이터 조회·집계·분포·추이 분석을 수행하세요.',
            },
            {
              title: '시각화 및 결과 작성',
              description: '분석 결과를 대시보드로 구성하고 보고서와 공유·반출 판단을 작성하세요.',
            },
          ];
    })(),
    deliverables: missionDeliverables,
  };
  return {
    ...defaults,
    ...mission.overview,
    ...(mission.overview?.background ? { backgroundHighlights: [] } : {}),
    ...(mission.overview?.goals && !mission.overview.instructions ? { instructions: [] } : {}),
    deliverables: missionDeliverables,
  };
}
