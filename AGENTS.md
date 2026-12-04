# DASL 프로젝트 규칙

## 폴더 구조

- 레이아웃 컴포넌트는 `src/layout/` 폴더의 파일로 관리한다.
- 라우팅 설정과 라우트 구성은 `src/routes/` 폴더의 파일로 관리한다.
- 페이지는 `src/pages/` 바로 아래에 파일로 두지 않고 페이지별 하위 폴더로 관리한다.
  예: `pages/home/HomePage.jsx`, `pages/color/ColorPage.jsx`.
- 로그인 페이지는 `pages/login/admin/`, `pages/login/professor/`, `pages/login/student/`로 나눈다.
  로그인 공통 컴포넌트는 `pages/login/components/`에 둔다.
- 라우트 파일에는 페이지 UI를 직접 작성하지 않고 페이지 컴포넌트를 연결한다.
- 새 기능을 구현하거나 구조를 변경할 때도 이 분리를 유지한다.

## 브랜드 기준

사용자가 제공한 컬러·로고·심볼을 프로젝트의 공식 브랜드 기준으로 사용한다.
앞으로 UI를 만들거나 수정할 때 아래 팔레트만 사용하고, 임의의 색상을 추가하지 않는다.

| 용도 | HEX | Tailwind 클래스 색상 이름 |
| --- | --- | --- |
| 메인, 주요 버튼, 활성 메뉴 | #2563EB | primary |
| 버튼 Hover, 강조 | #1E40AF | deep-blue |
| 그래프, 보조 요소 | #60A5FA | light-blue |
| 브랜드 배경, 다크 테마 | #101827 | navy |
| 선택 영역, 활성 메뉴 배경 | #EFF6FF | soft-blue |
| 전체 배경 | #F8FAFC | background |
| 카드 및 콘텐츠 배경 | #FFFFFF | surface |
| 기본 텍스트 | #0F172A | text |
| 보조 텍스트 | #64748B | muted |
| 비활성 텍스트 | #94A3B8 | disabled |
| 테두리 및 구분선 | #E2E8F0 | border |

색상 정의의 단일 기준은 `src/index.css`의 `@theme`이다. 컴포넌트에서는
`bg-primary`, `hover:bg-deep-blue`, `text-muted`, `border-border` 등의
의미 기반 클래스나 `var(--color-primary)` 등의 CSS 변수를 사용한다.
Tailwind 기본 색상이나 임의의 HEX/RGB/HSL 색상은 새로 사용하지 않는다.
상태는 지정 팔레트와 아이콘·문구를 함께 사용하여 구분한다.

## 아이콘

- UI 아이콘은 Lucide의 React 라이브러리 `lucide-react`로 통일한다.
- 필요한 아이콘만 이름으로 import하고 직접 그린 SVG나 문자 기호로 대체하지 않는다.
- 아이콘 색상은 지정 팔레트에서 가져오며 기본적으로 부모의 `currentColor`를 따른다.
- 장식용 아이콘에는 `aria-hidden="true"`를 지정하고, 아이콘만 있는 버튼에는 의미를 알 수 있는 `aria-label`을 제공한다.
- 공식 로고·심볼은 아래 원본 에셋을 그대로 사용한다.

## 로고와 심볼

- 로고 표기: `DASL.`. 영문 풀네임: `DATA ANALYTICS & SECURITY LAB`.
- 한글 설명: `데이터 보안활용 분석·실습플랫폼`.
- 공식 원본 에셋: `public/logo.png`(로고), `public/simbol.png`(심볼).
- 헤더에는 `/logo.png`, 파비콘에는 `/simbol.png`를 사용한다.
- 현재 원본은 파란색 그라데이션 심볼과 짙은 로고 글자로 구성되어 있다.
  에셋 내부 색상은 원본 그대로 보존하고 UI 팔레트는 위 지정 색상만 사용한다.
- 제공된 로고·심볼의 형태, 비율, 색상을 임의로 변경하거나 다른 아이콘으로 대체하지 않는다.
- 로고·심볼은 원본 파일을 재사용하며 `/color`에서 미리보기와 다운로드를 제공한다.

## 실습 검토 UI 공통 기준

- 검토 진입 버튼은 `src/components/review/ReviewTriggerButton.jsx`를 사용한다.
  시작 전에는 단계별 검토 명칭, 작성 중에는 `이어서 검토하기`, 완료 후에는
  `검토 결과 확인`을 표시한다.
- 우측 패널은 `src/layout/ReviewPanel.jsx`, 하단 작업 영역은
  `src/components/review/ReviewPanelActions.jsx`를 사용한다.
  패널 구조·버튼 스타일·상태 문구를 단계별로 복제하지 않는다.
- 결과 확인은 조회 상태로 열고, `검토 결과 수정`을 눌러야 편집할 수 있다.
  편집 중에는 `수정 취소`와 `수정 사항 저장`을 표시한다.
  상태 문구와 모드는 `src/components/review/reviewUiState.js`에서 관리한다.
- 패널을 열기만 해서는 저장된 결과나 완료 상태를 변경하지 않는다.
  수정 취소 시에는 마지막 등록 내용을 복원하고, 저장 시에는 필수 항목을 검증한다.
  미등록 작성 내용은 결과와 구분하여 보관하고, 입력 누락 사유는 하단에 표시한다.
- 제출·종료 등 기존 읽기 전용 조건은 유지한다.

## 실습 하단 이동 버튼

- 실습 페이지 하단 이동 영역은 `src/layout/StudentMissionActionBar.jsx`를 사용한다.
- 이동 대상의 경로와 메뉴명은 `src/routes/studentMissionNavigation.js`에서 관리하고
  사이드바와 하단 버튼에 함께 사용한다.
- 버튼 문구는 사이드바 메뉴명과 동일하게 표시하며 `으로 이동` 등의 접미사와 화살표는 붙이지 않는다.
- 데이터 선택 및 검토 등 기존 이동 조건은 `nextDisabled`와 사유로 유지한다.
