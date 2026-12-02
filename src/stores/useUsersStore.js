import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useUsersStore = create(
  persist(
    set => ({
      users: [],
      addUser: user => set(state => ({ users: [user, ...state.users] })),
      deleteUser: id => set(state => ({ users: state.users.filter(user => user.id !== id) })),
      updateUser: (id, changes) =>
        set(state => ({
          users: state.users.map(user =>
            user.id === id
              ? {
                  ...user,
                  name: changes.name,
                  username: changes.username,
                  university: changes.university,
                  status: changes.status,
                }
              : user
          ),
        })),
      updateUserStatus: (id, status) =>
        set(state => ({
          users: state.users.map(user => (user.id === id ? { ...user, status } : user)),
        })),
    }),
    { name: 'dasl.users', storage: createJSONStorage(() => sessionStorage) }
  )
);
