# DASL 미션·데이터셋 목업 자료

프로젝트 코드의 초기 목업을 추출한 자료입니다. 실제 공공기관에서 수집한 원본 데이터가 아니며, 브라우저에서 등록·수정한 데이터는 포함하지 않습니다.

## 파일 구성

- `missions.csv`: 미션 7개. ID, 제목, 담당 계정, 공개 여부, 마감일, 배경, 목표, 실습 안내, 제출물, 데이터셋 ID.
- `datasets.csv`: 데이터셋 12개. ID, 이름, 출처 표기, 유형, 소유자, 활성 여부, 현재 버전, 행·열 수, 컬럼, CSV 경로.
- `dataset-versions.csv`: 전체 36개 버전의 파일 정보, 행·열 수, 중복 행 수, 등록일, 변경 메모.
- `mission-datasets.csv`: 미션별 데이터셋 연결 23건. active=등록 및 활성, inactive=등록 및 비활성, missing=미등록.
- `dataset-usage-missions.csv`: 데이터셋 상세 화면의 활용 미션 예시 17개. 미션 관리 목록 7개와 별도로 정의된 목업입니다.
- `datasets/`: 데이터셋 12종 × 3개 버전 = 원본 내용과 동일한 CSV 36개.
- `catalog.json`: 미션 상세, 데이터셋 버전·프로파일·미리보기, 연결 정보를 포함한 구조화 자료.

CSV는 Excel에서 한글을 읽을 수 있는 UTF-8 BOM 형식입니다. 배열·객체는 CSV 셀 안에 JSON으로 저장했습니다. 데이터 행 수는 헤더를 제외한 수입니다.

## 데이터셋 목록 (현재 버전 v3)

| ID | 이름 | 행 수 | 열 수 | 상태 | CSV |
| --- | --- | ---: | ---: | --- | --- |
| population | 춘천시 인구 현황 | 90 | 8 | 활성 | [파일](datasets/population_v3.csv) |
| traffic | 지역별 교통량 | 99 | 8 | 활성 | [파일](datasets/traffic_v3.csv) |
| patients | 가상 환자 통계 | 108 | 8 | 활성 | [파일](datasets/patients_v3.csv) |
| waste | 생활폐기물 현황 | 117 | 8 | 비활성 | [파일](datasets/waste_v3.csv) |
| consumption | 지역별 소비 현황 | 126 | 8 | 활성 | [파일](datasets/consumption_v3.csv) |
| weather | 월별 기상 관측 | 135 | 8 | 활성 | [파일](datasets/weather_v3.csv) |
| education | 지역별 교육 통계 | 144 | 8 | 활성 | [파일](datasets/education_v3.csv) |
| facilities | 공공시설 이용 현황 | 153 | 8 | 활성 | [파일](datasets/facilities_v3.csv) |
| mobility | 대중교통 승하차 통계 | 162 | 8 | 비활성 | [파일](datasets/mobility_v3.csv) |
| health | 건강 지표 분석 자료 | 171 | 8 | 활성 | [파일](datasets/health_v3.csv) |
| commerce | 상권별 매출 집계 | 180 | 8 | 활성 | [파일](datasets/commerce_v3.csv) |
| tourism | 관광시설 방문 현황 | 189 | 8 | 활성 | [파일](datasets/tourism_v3.csv) |

## 미션 목록

| 미션 | 공개 여부 | 마감일 | 활성 데이터셋 수 / 설정 수 |
| --- | --- | --- | --- |
| 춘천시 인구 변화 및 지역 격차 분석 | 공개 | 2026-12-18 | 2 / 4 |
| 지역별 생활환경 분석 | 공개 | 2026-12-24 | 3 / 3 |
| 공공시설 분포 및 접근성 분석 | 공개 | 2026-12-24 | 2 / 3 |
| 지역별 교통사고 및 안전 현황 분석 | 공개 | 2026-12-24 | 2 / 5 |
| 고령화 추이 및 복지 수요 분석 | 비공개 | 2026-12-01 | 1 / 3 |
| 지역별 소비 패턴 및 상권 특성 분석 | 비공개 | 2026-11-27 | 2 / 3 |
| 생활폐기물 발생 추이 및 지역별 특성 분석 | 비공개 | 미설정 | 0 / 2 |

## 해석 시 참고

- 생성식으로 만든 실습용 데이터입니다. 출처·유형 표기는 목업 메타데이터입니다.
- 일부 열에는 결측값을 넣고, 0부터 센 행 번호 29, 58, 87…에는 직전 행을 복제하여 품질 검토 실습에 사용합니다.
- 인구/교육, 교통/승하차, 환자/건강, 폐기물/기상, 소비/상권, 시설/관광은 각각 같은 범주의 컬럼 구조를 사용합니다. 이름에 맞춘 실제 업무 데이터 구조는 아닙니다.
- 미션에서 참조하는 districts, households, accidents, safety, welfare는 등록 목업에 없습니다.
- waste와 mobility는 비활성입니다. 생활폐기물 미션은 현재 활성 데이터셋이 없습니다.
- 미션 설정의 데이터셋 개수와 실제 선택 가능한 개수는 다를 수 있습니다. availableDatasetIds는 등록 및 활성 여부만 반영하며, 계정별 접근 권한은 별도로 적용됩니다.

## 원본 코드

- 데이터 및 CSV 생성: `src/mocks/mockData.js`
- 미션 관리 목록: `src/pages/professor/missions/missionManagementData.js`
- 미션 배경·목표·안내: `src/pages/student/missions/overview/studentMissionOverviewData.js`
- 미션과 데이터셋 연결: `src/pages/student/missions/dataset/studentMissionDatasetData.js`
- 데이터셋 활용 미션 예시: `src/pages/admin/datasets/datasetMockMissions.js`
