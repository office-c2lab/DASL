import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { createServer } from 'vite';

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}

test('authentication hooks integrate API, role validation, store and cache', async t => {
  globalThis.sessionStorage = storage({ 'dasl.previewLogin': 'true', 'dasl.previewRole': 'admin' });
  globalThis.localStorage = storage();
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  });
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  try {
    const { default: api } = await server.ssrLoadModule('/src/api/axiosInstance.js');
    const { useAuthStore } = await server.ssrLoadModule('/src/stores/useAuthStore.js');
    const hooks = await server.ssrLoadModule('/src/hooks/useAuthApi.js');
    function mutation(useHook) {
      let result;
      function Capture() {
        result = useHook();
        return null;
      }
      renderToString(createElement(QueryClientProvider, { client }, createElement(Capture)));
      return result;
    }
    const response = (config, data, status = 200) => ({ config, data, status, headers: {} });
    const student = { name: '서버 학생', role: 'student' };

    await t.test('old preview storage cannot authenticate the user', () => {
      assert.equal(useAuthStore.getState().isLoggedIn, false);
      assert.equal(useAuthStore.getState().isInitialized, false);
    });

    await t.test(
      'all login pages send only credentials and adopt the verified server user',
      async () => {
        for (const role of ['student', 'professor', 'admin']) {
          const loginId = `${role}-098`;
          const calls = [];
          const user = { name: '서버 사용자', role };
          client.setQueryData(['private', 'old-account'], ['private-data']);
          api.defaults.adapter = async config => {
            calls.push(config);
            return response(config, user);
          };
          const result = await mutation(hooks.useLogin).mutateAsync({
            loginId: ` ${loginId} `,
            password: '098',
            role,
          });
          assert.deepEqual(JSON.parse(calls[0].data), { login_id: loginId, password: '098' });
          assert.deepEqual(
            calls.map(call => call.url),
            ['/auth/login', '/auth/me']
          );
          assert.equal(result.role, role);
          assert.equal(useAuthStore.getState().role, role);
          assert.equal(useAuthStore.getState().name, user.name);
          assert.equal(useAuthStore.getState().profile.username, loginId);
          assert.equal(client.getQueryData(['private', 'old-account']), undefined);
          assert.equal(client.getQueryData(hooks.authQueryKeys.currentUser).role, role);
        }
      }
    );

    await t.test('empty credentials do not fall back to a mock account', async () => {
      let calls = 0;
      api.defaults.adapter = async config => {
        calls++;
        return response(config, student);
      };
      await assert.rejects(
        mutation(hooks.useLogin).mutateAsync({ loginId: '', password: '', role: 'student' }),
        /입력/
      );
      assert.equal(calls, 0);
      assert.equal(useAuthStore.getState().isLoggedIn, false);
    });

    await t.test(
      'API students save and restore mock practice with a stable isolated ID',
      async () => {
        const { getMockDomain } = await server.ssrLoadModule('/src/services/mockDataRepository.js');
        const { useStudentMissionStore } = await server.ssrLoadModule(
          '/src/stores/useStudentMissionStore.js'
        );
        const { saveStudentPracticeCheckpoint, restoreStudentPracticeCheckpoint } =
          await server.ssrLoadModule('/src/services/studentPracticeCheckpoint.js');
        const missionId = 'regional-living-linkage';
        const initialCount = getMockDomain().users.length;
        useAuthStore.getState().setUser(student, 'api-only-student');
        const studentId = useAuthStore.getState().profile.userId;
        assert.ok(studentId);
        assert.equal(getMockDomain().users.length, initialCount + 1);
        useStudentMissionStore.setState({
          datasetSelections: { [studentId]: { [missionId]: 'population' } },
        });
        saveStudentPracticeCheckpoint(missionId, 'dataset');
        const key = JSON.stringify([studentId, missionId]);
        assert.equal(
          getMockDomain().studentPracticeSnapshots[key].work.missionState.datasetSelections[
            studentId
          ][missionId],
          'population'
        );

        useAuthStore.getState().logout();
        useAuthStore
          .getState()
          .setUser({ name: '다른 학생', role: 'student' }, 'other-api-student');
        const otherId = useAuthStore.getState().profile.userId;
        assert.notEqual(otherId, studentId);
        assert.equal(
          getMockDomain().studentPracticeSnapshots[JSON.stringify([otherId, missionId])],
          undefined
        );

        // A reload clears in-memory auth while retaining the session account hint.
        useAuthStore.setState({ isLoggedIn: false, profile: {} });
        useAuthStore.getState().setUser({ name: '다른 학생', role: 'student' });
        assert.equal(useAuthStore.getState().profile.userId, otherId);
        useAuthStore.getState().setUser(student, 'api-only-student');
        assert.equal(useAuthStore.getState().profile.userId, studentId);
        useStudentMissionStore.setState({ datasetSelections: {} });
        restoreStudentPracticeCheckpoint(missionId);
        assert.equal(
          useStudentMissionStore.getState().datasetSelections[studentId][missionId],
          'population'
        );

        useAuthStore.getState().setUser(student, 'student01');
        assert.equal(useAuthStore.getState().profile.userId, 'user-student01');
        assert.throws(() => saveStudentPracticeCheckpoint('missing-mission', 'dataset'), /미션/);
        useAuthStore.getState().logout();
      }
    );

    await t.test(
      'practice saves and finishes with a stale mission catalog and restores a missing local student',
      async () => {
        const load = path => server.ssrLoadModule(`/src/${path}`);
        const { getMockDomain, replaceMockDomain } = await load('services/mockDataRepository.js');
        const { useStudentMissionStore } = await load('stores/useStudentMissionStore.js');
        const { useStudentSubmissionStore } = await load('stores/useStudentSubmissionStore.js');
        const {
          saveStudentPracticeCheckpoint,
          restoreStudentPracticeCheckpoint,
          finishStudentPracticeRound,
        } = await load('services/studentPracticeCheckpoint.js');
        const previousMissions = getMockDomain().professorMissions;
        useAuthStore.getState().setUser(student, 'practice-recovery-student');
        const studentId = useAuthStore.getState().profile.userId;
        const missionId = 'chuncheon-population';
        const key = JSON.stringify([studentId, missionId]);
        try {
          useStudentMissionStore.setState({
            datasetSelections: { [studentId]: { [missionId]: 'population' } },
          });
          for (const professorMissions of [[], [{ id: 'unrelated', title: '다른 미션' }]]) {
            replaceMockDomain({ ...getMockDomain(), professorMissions });
            saveStudentPracticeCheckpoint(missionId, 'dataset');
            assert.equal(getMockDomain().studentPracticeSnapshots[key].studentId, studentId);
            assert.deepEqual(getMockDomain().professorMissions, professorMissions);
          }
          replaceMockDomain({
            ...getMockDomain(),
            users: getMockDomain().users.filter(user => user.id !== studentId),
          });
          saveStudentPracticeCheckpoint(missionId, 'profiling');
          assert.equal(
            getMockDomain().users.find(user => user.username === 'practice-recovery-student').id,
            studentId
          );
          assert.equal(useAuthStore.getState().profile.userId, studentId);
          useStudentMissionStore.setState({ datasetSelections: {} });
          restoreStudentPracticeCheckpoint(missionId);
          assert.equal(
            useStudentMissionStore.getState().datasetSelections[studentId][missionId],
            'population'
          );
          assert.throws(() => saveStudentPracticeCheckpoint('unknown-mission', 'dataset'), /미션/);
          useStudentSubmissionStore.setState({
            submissions: {
              [key]: [
                {
                  id: 'recovery-submission',
                  submittedAt: '2026-12-17T05:00:00Z',
                  report: { interpretation: '분석 결과' },
                },
              ],
            },
          });
          finishStudentPracticeRound(missionId, 1);
          const round = getMockDomain().studentPracticeRounds[key];
          assert.equal(round.currentNumber, 2);
          assert.equal(round.history.length, 1);
          assert.equal(round.history[0].mission.id, missionId);
        } finally {
          replaceMockDomain({ ...getMockDomain(), professorMissions: previousMissions });
          useAuthStore.getState().logout();
        }
      }
    );

    await t.test(
      'API professors can manage sample students and persist isolated result feedback',
      async () => {
        const load = path => server.ssrLoadModule(`/src/${path}`);
        const { getMockDomain } = await load('services/mockDataRepository.js');
        const { canManageUser } = await load('pages/admin/users/userAccess.js');
        const {
          getProfessorSubmissionRows,
          getProfessorSubmissionMissions,
          getProfessorSubmissionDetail,
        } = await load('pages/professor/students/progress/practiceSubmissions.js');
        const { useUsersStore } = await load('stores/useUsersStore.js');
        const { useMissionAssignmentsStore } = await load('stores/useMissionAssignmentsStore.js');
        const actor = { role: 'professor', account: 'api-professor-preview' };
        const professor = { role: 'professor', name: '연동 교수자' };
        const paths = [];
        api.defaults.adapter = async config => {
          paths.push(config.url);
          return response(config, professor);
        };
        await mutation(hooks.useLogin).mutateAsync({
          loginId: actor.account,
          password: '098',
          role: actor.role,
        });
        assert.deepEqual(paths, ['/auth/login', '/auth/me']);
        const professorId = useAuthStore.getState().profile.userId;
        let data = getMockDomain();
        const students = data.users.filter(user => canManageUser(data, actor, user));
        assert.equal(students.length, 7);
        const rows = getProfessorSubmissionRows(data, actor);
        assert.equal(getProfessorSubmissionMissions(data, actor, rows).length, 7);
        assert.ok(rows.length > 0);
        assert.ok(rows.some(row => row.feedback));
        const pending = rows.find(row => !row.feedback);
        assert.ok(pending);
        const detail = getProfessorSubmissionDetail(
          data,
          actor,
          pending.student.id,
          pending.mission.id,
          { roundNumber: pending.roundNumber }
        );
        assert.ok(detail.submission?.artifacts);
        assert.equal(detail.submission.artifacts.professorName, professor.name);
        useMissionAssignmentsStore
          .getState()
          .saveFeedbackDraft(
            pending.student.id,
            pending.mission.id,
            '작성 중 의견',
            pending.submittedAt
          );
        useMissionAssignmentsStore
          .getState()
          .saveFeedback(
            pending.student.id,
            pending.mission.id,
            '분석 기준을 확인했습니다.',
            pending.submittedAt
          );
        useUsersStore.getState().updateUserStatus(students[0].id, 'inactive');
        assert.equal(
          getMockDomain().users.find(user => user.id === students[0].id).status,
          'inactive'
        );
        useUsersStore.getState().updateUserStatus(students[0].id, 'active');
        const added = {
          id: 'professor-added-sample-student',
          username: 'added-sample-student',
          name: '추가 학생',
          role: 'student',
          status: 'active',
          createdAt: '2026-12-17T00:00:00Z',
        };
        await useUsersStore.getState().addUser(added, 'sample-password');
        data = getMockDomain();
        assert.equal(data.users.find(user => user.id === added.id).createdByUserId, professorId);
        const missionCount = data.professorMissions.length;
        useAuthStore.getState().logout();
        useAuthStore.getState().setUser(professor, actor.account);
        assert.equal(useAuthStore.getState().profile.userId, professorId);
        assert.equal(getMockDomain().professorMissions.length, missionCount);
        assert.equal(
          getProfessorSubmissionRows(getMockDomain(), actor).find(row => row.id === pending.id)
            .feedback,
          '분석 기준을 확인했습니다.'
        );
        const otherActor = { role: 'professor', account: 'other-api-professor-preview' };
        useAuthStore
          .getState()
          .setUser({ role: 'professor', name: '다른 교수자' }, otherActor.account);
        data = getMockDomain();
        assert.equal(
          getProfessorSubmissionDetail(data, otherActor, pending.student.id, pending.mission.id),
          null
        );
        assert.equal(
          canManageUser(
            data,
            otherActor,
            data.users.find(user => user.id === added.id)
          ),
          false
        );
        useAuthStore.getState().logout();
      }
    );

    await t.test(
      'server sessions without a student or professor account hint request a fresh login',
      () => {
        for (const role of ['student', 'professor']) {
          useAuthStore.getState().logout();
          useAuthStore.getState().setUser({ ...student, role });
          assert.equal(useAuthStore.getState().isLoggedIn, false);
          assert.equal(useAuthStore.getState().isInitialized, true);
          assert.deepEqual(useAuthStore.getState().profile, {});
        }
      }
    );

    await t.test(
      'wrong-role login logs out the server session and never grants page access',
      async () => {
        const paths = [];
        api.defaults.adapter = async config => {
          paths.push(config.url);
          return response(config, student);
        };
        await assert.rejects(
          mutation(hooks.useLogin).mutateAsync({ loginId: '098', password: '098', role: 'admin' }),
          /로그인에 실패했습니다\./
        );
        assert.deepEqual(paths, ['/auth/login', '/auth/logout']);
        assert.equal(useAuthStore.getState().isLoggedIn, false);
      }
    );

    await t.test('unusable cookies cannot produce a successful login', async () => {
      api.defaults.adapter = async config => {
        if (config.url === '/auth/login') return response(config, student);
        throw new AxiosError(
          'Unauthorized',
          'ERR_BAD_REQUEST',
          config,
          null,
          response(config, {}, 401)
        );
      };
      await assert.rejects(
        mutation(hooks.useLogin).mutateAsync({ loginId: '098', password: '098', role: 'student' })
      );
      assert.equal(useAuthStore.getState().isLoggedIn, false);
    });

    await t.test(
      'logout failure is visible and successful logout clears account and cached data',
      async () => {
        useAuthStore.getState().setUser(student, '098');
        client.setQueryData(['private'], ['secret']);
        api.defaults.adapter = async config => {
          throw new AxiosError('offline', 'ERR_NETWORK', config);
        };
        await assert.rejects(mutation(hooks.useLogout).mutateAsync());
        assert.equal(useAuthStore.getState().isLoggedIn, true);
        api.defaults.adapter = async config => response(config, '', 204);
        await mutation(hooks.useLogout).mutateAsync();
        assert.equal(useAuthStore.getState().isLoggedIn, false);
        assert.deepEqual(useAuthStore.getState().profile, {});
        assert.equal(client.getQueryData(['private']), undefined);
        assert.equal(client.getQueryData(hooks.authQueryKeys.currentUser), null);
      }
    );
  } finally {
    client.clear();
    await server.close();
    delete globalThis.sessionStorage;
    delete globalThis.localStorage;
    delete globalThis.window;
  }
});
