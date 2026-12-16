import {
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  GraduationCap,
  Settings,
  Users,
} from 'lucide-react';
import { getPracticeListLabel, professorPracticeListPath } from './professorPracticeNavigation';

export const roleNavigation = {
  student: [
    { to: '/student/missions', label: '실습 미션', icon: FlaskConical, end: false },
    { to: '/student/results', label: '나의 실습 결과', icon: ClipboardCheck, end: false },
  ],
  professor: [
    {
      to: '/professor/users/students',
      label: '학생 관리',
      icon: GraduationCap,
      end: false,
    },
    { to: '/professor/missions', label: '미션 관리', icon: BookOpen, end: false },

    {
      to: professorPracticeListPath,
      label: getPracticeListLabel('professor'),
      icon: ClipboardCheck,
      end: false,
    },
  ],
  admin: [
    {
      label: '사용자 관리',
      icon: Users,
      children: [
        { to: '/admin/users/students', label: '학생 관리' },
        { to: '/admin/users/professors', label: '교수자 관리' },
      ],
    },
    {
      label: '시스템 설정',
      icon: Settings,
      children: [
        { to: '/admin/system/logs', label: '시스템 로그' },
        { to: '/admin/system/backup', label: '백업 복원' },
      ],
    },
  ],
};

export const getRoleHomePath = role => {
  if (role === 'student') return '/student/missions';
  if (role === 'professor') return '/professor/users/students';
  if (role === 'admin') return '/admin/users/students';
  return `/${role}/home`;
};

export const rolePages = Object.entries(roleNavigation).flatMap(([role, items]) =>
  items.flatMap(item =>
    (item.children ?? [item])
      .filter(page => page.to !== `/${role}/home`)
      .map(page => ({ ...page, role, section: item.children ? item.label : null }))
  )
);
