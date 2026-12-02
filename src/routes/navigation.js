import {
  BookOpen,
  ClipboardCheck,
  Database,
  FlaskConical,
  GraduationCap,
  House,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';

export const roleNavigation = {
  student: [
    { to: '/student/home', label: '홈', icon: House },
    {
      label: '실습 미션',
      icon: FlaskConical,
      children: [
        { to: '/student/missions/overview', label: '미션 개요' },
        { to: '/student/missions/dataset', label: '데이터 선택' },
        { to: '/student/missions/profiling', label: '데이터 프로파일링' },
        { to: '/student/missions/governance', label: '보안 및 거버넌스 판단' },
        { to: '/student/missions/preprocessing', label: '데이터 전처리 및 연계' },
        { to: '/student/missions/analysis', label: '데이터 분석' },
        { to: '/student/missions/visualization', label: '시각화 및 대시보드' },
        { to: '/student/missions/submission', label: '결과 작성 및 제출' },
      ],
    },
    { to: '/student/results', label: '나의 실습 결과', icon: ClipboardCheck },
    { to: '/student/feedback', label: '교수자 피드백', icon: MessageSquare },
  ],
  professor: [
    { to: '/professor/home', label: '홈', icon: House },
    {
      label: '데이터셋 관리',
      icon: Database,
      children: [
        { to: '/professor/datasets', label: '데이터셋 목록' },
        { to: '/professor/datasets/new', label: '데이터셋 등록' },
        { to: '/professor/datasets/profiling', label: '프로파일링 결과' },
      ],
    },
    {
      label: '미션 관리',
      icon: BookOpen,
      children: [
        { to: '/professor/missions', label: '미션 목록' },
        { to: '/professor/missions/new', label: '미션 등록' },
      ],
    },
    { to: '/professor/students', label: '학생 실습 현황', icon: GraduationCap },
    { to: '/professor/feedback', label: '결과 검토 및 피드백', icon: MessageSquare },
    { to: '/professor/results', label: '실습 결과 관리', icon: ClipboardCheck },
  ],
  admin: [
    { to: '/admin/home', label: '홈', icon: House },
    {
      label: '사용자 관리',
      icon: Users,
      children: [
        { to: '/admin/users/students', label: '학생 관리' },
        { to: '/admin/users/professors', label: '교수자 관리' },
        { to: '/admin/users/admins', label: '관리자 관리' },
      ],
    },
    {
      label: '데이터셋 관리',
      icon: Database,
      children: [
        { to: '/admin/datasets', label: '데이터셋 목록' },
        { to: '/admin/datasets/new', label: '데이터셋 등록' },
      ],
    },
    {
      label: '시스템 관리',
      icon: Settings,
      children: [
        { to: '/admin/system/roles', label: '역할 및 권한 관리' },
        { to: '/admin/system/data-security-policy', label: '데이터 보안 정책' },
        { to: '/admin/system/backup', label: '데이터 백업 및 복구' },
      ],
    },
  ],
};

export const rolePages = Object.entries(roleNavigation).flatMap(([role, items]) =>
  items.flatMap(item =>
    (item.children ?? [item])
      .filter(page => page.to !== `/${role}/home`)
      .map(page => ({ ...page, role, section: item.children ? item.label : null }))
  )
);
