import { v4 as uuidv4 } from "uuid";
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createMissionAssistantMockAnswer } from '../services/missionAiAssistantMock.js';

const empty = () => ({ messages: [], draft: '', pendingQuestion: '', error: '' });
export const useMissionAssistantStore = create(
  persist(
    (set, get) => ({
      conversations: {},
      setDraft: (key, draft) =>
        set(state => ({
          conversations: {
            ...state.conversations,
            [key]: { ...(state.conversations[key] ?? empty()), draft: draft.slice(0, 4000) },
          },
        })),
      resetConversation: key => {
        if (get().conversations[key]?.pendingQuestion) return false;
        set(state => ({ conversations: { ...state.conversations, [key]: empty() } }));
        return true;
      },
      ask: async (key, context, question, respond = createMissionAssistantMockAnswer) => {
        const prompt = question.trim();
        if (!prompt || prompt.length > 4000 || get().conversations[key]?.pendingQuestion)
          return false;
        const snapshot = structuredClone(context);
        set(state => ({
          conversations: {
            ...state.conversations,
            [key]: {
              ...(state.conversations[key] ?? empty()),
              draft: '',
              pendingQuestion: prompt,
              error: '',
            },
          },
        }));
        try {
          const content = await respond(snapshot, prompt);
          set(state => {
            const previous = state.conversations[key] ?? empty();
            return {
              conversations: {
                ...state.conversations,
                [key]: {
                  ...previous,
                  pendingQuestion: '',
                  messages: [
                    ...previous.messages,
                    { id: uuidv4(), role: 'user', content: prompt },
                    { id: uuidv4(), role: 'assistant', content },
                  ],
                },
              },
            };
          });
          return true;
        } catch {
          set(state => ({
            conversations: {
              ...state.conversations,
              [key]: {
                ...(state.conversations[key] ?? empty()),
                draft: prompt,
                pendingQuestion: '',
                error: '답변을 준비하지 못했어요. 질문을 다시 보내 주세요.',
              },
            },
          }));
          return false;
        }
      },
    }),
    {
      name: 'dasl.missionAssistant',
      storage: createJSONStorage(() => sessionStorage),
      partialize: state => ({
        conversations: Object.fromEntries(
          Object.entries(state.conversations).map(([key, conversation]) => [
            key,
            {
              messages: conversation.messages,
              draft: conversation.pendingQuestion || conversation.draft,
              pendingQuestion: '',
              error: '',
            },
          ])
        ),
      }),
    }
  )
);
