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
import { getDatasetNavigation } from './datasetNavigation';

export const roleNavigation = {
  student: [
    { to: '/student/missions', label: '실습 미션', icon: FlaskConical, end: false },
    { to: '/student/results', label: '나의 실습 결과', icon: ClipboardCheck },
    { to: '/student/feedback', label: '교수자 피드백', icon: MessageSquare },
  ],
  professor: [
    { to: '/professor/home', label: '홈 대시보드', icon: House },
    { label: '데이터셋 관리', icon: Database, children: getDatasetNavigation('professor') },
    { to: '/professor/missions', label: '미션 관리', icon: BookOpen, end: false },
    {
      label: '학생 및 실습 관리',
      icon: GraduationCap,
      children: [
        { to: '/professor/users/students', label: '학생 관리' },
        { to: '/professor/students/assignments', label: '미션 배정', end: false },
        { to: '/professor/students/progress', label: '실습 현황', end: false },
      ],
    },
    { to: '/professor/feedback', label: '결과 검토 및 피드백', icon: MessageSquare },
    { to: '/professor/results', label: '실습 결과 관리', icon: ClipboardCheck },
  ],
  admin: [
    { to: '/admin/home', label: '홈 대시보드', icon: House },
    {
      label: '사용자 관리',
      icon: Users,
      children: [
        { to: '/admin/users/students', label: '학생 관리' },
        { to: '/admin/users/professors', label: '교수자 관리' },
        { to: '/admin/students/progress', label: '실습 현황', end: false },
      ],
    },
    { label: '데이터셋 관리', icon: Database, children: getDatasetNavigation('admin') },
    {
      label: '시스템 관리',
      icon: Settings,
      children: [
        { to: '/admin/system/data-security-policy', label: '데이터 보안 정책' },
        { to: '/admin/system/backup', label: '데이터 백업 및 복구' },
        { to: '/admin/system/logs', label: '시스템 로그' },
      ],
    },
  ],
};

export const getRoleHomePath = role => (role === 'student' ? '/student/missions' : `/${role}/home`);

export const rolePages = Object.entries(roleNavigation).flatMap(([role, items]) =>
  items.flatMap(item =>
    (item.children ?? [item])
      .filter(page => page.to !== `/${role}/home`)
      .map(page => ({ ...page, role, section: item.children ? item.label : null }))
  )
);
