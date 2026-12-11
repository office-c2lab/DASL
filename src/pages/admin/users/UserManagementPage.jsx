import { useState } from 'react';
import { Users } from 'lucide-react';
import { toast } from 'sonner';
import StatusToggle from '../../../components/forms/StatusToggle';
import ListFilterBar from '../../../components/filters/ListFilterBar';
import CustomDropdown from '../../../components/dropdown/CustomDropdown';
import FixedPaginationBar from '../../../components/pagination/FixedPaginationBar';
import { roleLabels, useAuthStore } from '../../../stores/useAuthStore';
import { getStudentProfessors } from './student/studentProfessors';
import { canManageUser } from './userAccess';
import { filterUsers, formatCreatedAt, paginateUsers } from './userList';
import { useUsersStore } from '../../../stores/useUsersStore';
import UserDialog from './UserDialog';
import useAdaptiveRowsPerPage from '../../../hooks/useAdaptiveRowsPerPage';

const EMPTY_USERS = [];
const statuses = {
  active: { label: '활성' },
  inactive: { label: '비활성' },
};

export default function UserManagementPage({ userRole, users = EMPTY_USERS }) {
  const { containerRef, rowsPerPage, reserveHeight } = useAdaptiveRowsPerPage();
  const registeredUsers = useUsersStore(state => state.users);
  const professorStudents = useUsersStore(state => state.professorStudents);
  const domain = { users: registeredUsers, professorStudents };
  const canEditProfessors = useAuthStore(state => state.role === 'admin');
  const role = useAuthStore(state => state.role);
  const account = useAuthStore(state => state.profile?.username);
  const professors = registeredUsers.filter(user => user.role === 'professor');
  const addUser = useUsersStore(state => state.addUser);
  const updateUser = useUsersStore(state => state.updateUser);
  const deleteUser = useUsersStore(state => state.deleteUser);
  const [selectedUser, setSelectedUser] = useState(null);
  const updateUserStatus = useUsersStore(state => state.updateUserStatus);
  const resetPassword = useUsersStore(state => state.resetPassword);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const allUsers = [...registeredUsers, ...users];
  const visibleUsers = allUsers.filter(user => canManageUser(domain, { role, account }, user));
  const editableUser = visibleUsers.find(user => user.id === selectedUser?.id);
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const filteredUsers = filterUsers(visibleUsers, { role: userRole, query, status });
  const { rows, currentPage, totalPages } = paginateUsers(filteredUsers, page, rowsPerPage);
  const hasFilters = Boolean(query || status);

  function search(query) {
    setQuery(query);
    setPage(1);
  }

  function reset() {
    setStatus('');
    setQuery('');
    setPage(1);
  }

  return (
    <section aria-label={`${roleLabels[userRole]} 관리`} className="space-y-6">
      <ListFilterBar
        value={searchInput}
        onValueChange={setSearchInput}
        onSearch={search}
        onReset={reset}
        searchLabel="사용자 검색"
        showSearchLabel={false}
        placeholder="이름, 아이디 검색"
        onAdd={() => setRegistrationOpen(true)}
        addLabel={`${roleLabels[userRole]} 등록`}
        filters={
          <CustomDropdown
            ariaLabel="상태"
            value={status}
            onChange={value => {
              setStatus(value);
              setPage(1);
            }}
            options={[
              { value: '', label: '전체 상태' },
              ...Object.entries(statuses).map(([value, config]) => ({
                value,
                label: config.label,
              })),
            ]}
            className="w-full shrink-0 sm:w-32"
          />
        }
      />

      <div
        ref={containerRef}
        className="overflow-hidden rounded-2xl border border-border bg-surface"
      >
        <div
          data-table-list-header
          className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"
        >
          <p className="text-sm text-muted" role="status">
            전체{' '}
            <span className="font-semibold text-primary">
              {filteredUsers.length.toLocaleString('ko-KR')}
            </span>
            명
          </p>
          <span className="text-xs text-muted">페이지당 {rowsPerPage}명</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 table-fixed text-left text-sm">
            <caption className="sr-only">{roleLabels[userRole]} 사용자 목록</caption>
            <thead className="bg-background text-muted">
              <tr>
                {[
                  '이름',
                  '아이디',
                  ...(userRole === 'student' ? ['담당 교수'] : []),
                  '상태',
                  '생성일',
                ].map(label => (
                  <th
                    key={label}
                    scope="col"
                    className="border-b border-border px-5 py-3 font-medium"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(user => (
                <tr
                  key={user.id}
                  data-table-row
                  onClick={event => {
                    if (!event.target.closest('button, a, input')) setSelectedUser(user);
                  }}
                  className="cursor-pointer transition-colors hover:bg-background"
                >
                  <td className="break-words px-5 py-2.5 font-medium text-text">
                    <button
                      type="button"
                      onClick={() => setSelectedUser(user)}
                      aria-label={`${user.name || user.username} 수정`}
                      aria-haspopup="dialog"
                      className="cursor-pointer text-left hover:text-primary focus-visible:rounded focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {user.name || '미등록'}
                    </button>
                  </td>
                  <td className="break-all px-5 py-2.5 text-text">{user.username || '미등록'}</td>
                  {userRole === 'student' && (
                    <td className="break-words px-5 py-2.5 text-text">
                      {getStudentProfessors(domain, user.id)
                        .map(professor => professor.name || professor.username)
                        .join(', ') || '미지정'}
                    </td>
                  )}
                  <td className="px-5 py-2.5">
                    <StatusToggle
                      showState={false}
                      label={`${user.name || user.username} 계정 활성 상태`}
                      checked={user.status === 'active'}
                      onChange={checked => {
                        try {
                          updateUserStatus(user.id, checked ? 'active' : 'inactive');
                          toast.success(`계정이 ${checked ? '활성화' : '비활성화'}되었습니다.`);
                        } catch (error) {
                          toast.error(error.message);
                        }
                      }}
                    />
                  </td>
                  <td className="px-5 py-2.5 whitespace-nowrap text-muted">
                    {formatCreatedAt(user.createdAt)}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={userRole === 'student' ? 5 : 4} className="px-5 py-20 text-center">
                    <Users size={32} className="mx-auto mb-3 text-disabled" aria-hidden="true" />
                    <p className="font-medium text-text">
                      {hasFilters ? '검색 결과가 없습니다.' : '등록된 사용자가 없습니다.'}
                    </p>
                    {hasFilters && (
                      <p className="mt-2 text-sm text-muted">검색어나 상태 조건을 변경해 주세요.</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <FixedPaginationBar
        reserveHeight={reserveHeight}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
      />
      {editableUser && (
        <UserDialog
          key={editableUser.id}
          userRole={userRole}
          user={editableUser}
          users={visibleUsers}
          professors={professors}
          assignedProfessorIds={getStudentProfessors(domain, editableUser.id).map(user => user.id)}
          canEditProfessors={canEditProfessors}
          onClose={() => setSelectedUser(null)}
          onSave={user => updateUser(user.id, user)}
          onDelete={() => deleteUser(editableUser.id)}
          onResetPassword={resetPassword}
        />
      )}
      {registrationOpen && (
        <UserDialog
          userRole={userRole}
          users={visibleUsers}
          professors={professors}
          canEditProfessors={canEditProfessors}
          onClose={() => setRegistrationOpen(false)}
          onSave={async (user, password) => {
            await addUser(user, password);
            setSearchInput('');
            reset();
          }}
        />
      )}
    </section>
  );
}
