import PanelCloseButton from '../components/panels/PanelCloseButton';
import { panelTitleClass } from './panelStyles';
// Adapted from sift/src/pages/AIAssistantPanel.jsx with local mock conversations.
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, MessageSquarePlus, Send, Sparkles } from 'lucide-react';
import ConfirmDialog from '../components/dialogs/ConfirmDialog';
import { useMissionAssistantStore } from '../stores/useMissionAssistantStore';
import {
  getMissionAssistantScope,
  missionAssistantStageGuides,
  getMissionAssistantQuestions,
} from '../services/missionAiAssistantMock';
import './MissionAiAssistantPanel.css';

const emptyConversation = { messages: [], draft: '', pendingQuestion: '', error: '' };
function WaitingMessage() {
  return (
    <div
      role="status"
      className="flex w-fit items-center gap-2 rounded-xl bg-soft-blue p-3 text-sm text-muted"
    >
      <span>답변을 준비하고 있어요</span>
      <span className="mission-ai-loading-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

export default function MissionAiAssistantPanel({
  id,
  triggerId,
  context,
  onClose,
  embedded = false,
}) {
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const inputRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  const [confirmNewChat, setConfirmNewChat] = useState(false);
  const scope = getMissionAssistantScope(context);
  const state = useMissionAssistantStore();
  const conversation = state.conversations[scope] ?? emptyConversation;
  const { messages, draft, pendingQuestion, error } = conversation;
  const suggestions = getMissionAssistantQuestions(context);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (embedded) return;
    const dialog = dialogRef.current;
    const trigger = document.getElementById(triggerId) ?? document.activeElement;
    const media = window.matchMedia('(min-width: 1280px)');
    const display = () => {
      if (dialog.open) dialog.close();
      if (media.matches) dialog.show();
      else dialog.showModal();
      dialog.setAttribute('aria-modal', String(!media.matches));
      inputRef.current?.focus({ preventScroll: true });
    };
    display();
    media.addEventListener('change', display);
    const keydown = event => {
      if (
        media.matches &&
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('dialog:modal')
      ) {
        event.preventDefault();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      media.removeEventListener('change', display);
      document.removeEventListener('keydown', keydown);
      dialog.close();
      const target = document.getElementById(triggerId) ?? trigger;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [triggerId, embedded]);
  useEffect(() => {
    const content = contentRef.current;
    content?.scrollTo({
      top: messages.length || pendingQuestion ? content.scrollHeight : 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [scope, messages.length, pendingQuestion]);
  function ask(question) {
    void state.ask(scope, context, question);
  }
  const Panel = embedded ? 'section' : 'dialog';
  return (
    <>
      <Panel
        id={id}
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        className={
          embedded
            ? 'mission-ai-panel flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface p-3 text-text'
            : 'mission-ai-panel fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-80 max-w-full min-w-0 flex-col overflow-hidden border border-border bg-surface p-3 text-text shadow-xl shadow-navy/10 outline-none open:flex backdrop:bg-navy/30 xl:static xl:h-full xl:max-h-none xl:shrink-0 xl:rounded-2xl xl:shadow-none'
        }
      >
        <header className="flex shrink-0 items-center gap-2 border-b border-border pb-3">
          <Sparkles size={21} aria-hidden="true" className="shrink-0 text-primary" />
          <h2 id={titleId} className={`min-w-0 flex-1 ${panelTitleClass}`}>
            AI 학습 도우미
          </h2>
          <button
            type="button"
            onClick={() => setConfirmNewChat(true)}
            disabled={Boolean(pendingQuestion) || !messages.length}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-background px-2 text-xs font-medium text-muted hover:bg-soft-blue hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageSquarePlus size={14} aria-hidden="true" />새 대화
          </button>
          <PanelCloseButton onClose={onClose} ariaLabel="AI 어시스턴트 닫기" />
        </header>
        <div ref={contentRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
          <div className="space-y-2 rounded-xl border border-border bg-soft-blue p-3">
            <strong className="text-sm font-semibold text-text">
              {context.stage === 'submission'
                ? '보고서 작성을 도와드릴게요.'
                : (missionAssistantStageGuides[context.stage]?.title ??
                  '데이터에 대해 질문해 보세요.')}
            </strong>
            <p className="text-xs leading-5 text-muted">
              {context.stage === 'submission'
                ? '저장된 대시보드와 분석 결과를 참고하여 결과 해석과 시사점을 함께 정리할 수 있어요.'
                : (missionAssistantStageGuides[context.stage]?.description ??
                  '분석 조건, 기초 통계, 데이터 정제와 결과 해석을 함께 살펴볼 수 있어요.')}
            </p>
            <p className="text-xs leading-5 text-muted">
              {context.stage === 'submission' ? '참조 분석 결과 · ' : '선택 데이터 · '}
              {context.datasets.length
                ? context.datasets.map(dataset => dataset.name).join(' · ')
                : '선택 전'}
            </p>
            <span className="inline-block text-xs font-medium text-primary">실습용 목업 응답</span>
          </div>
          {!messages.length && !pendingQuestion && (
            <div aria-label="추천 질문" className="mt-3 grid gap-2">
              {suggestions.map(question => (
                <button
                  key={question}
                  type="button"
                  onClick={() => ask(question)}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-3xl border border-border bg-surface px-3 py-2 text-left text-sm leading-5 text-text hover:bg-background hover:border-light-blue"
                >
                  {question}
                  <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-primary" />
                </button>
              ))}
            </div>
          )}
          <div role="log" aria-label="AI 대화 내용" aria-live="polite" className="space-y-3 pt-3">
            {messages.map(message => (
              <p
                key={message.id}
                className={
                  message.role === 'user'
                    ? 'ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-surface'
                    : 'rounded-2xl rounded-tl-sm bg-background p-3 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-text'
                }
              >
                {message.content}
              </p>
            ))}
            {pendingQuestion && (
              <>
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-surface">
                  {pendingQuestion}
                </p>
                <WaitingMessage />
              </>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-soft-blue p-3 text-xs leading-5 text-primary"
            >
              {error}
            </p>
          )}
        </div>
        <form
          onSubmit={event => {
            event.preventDefault();
            ask(draft);
          }}
          className="flex min-h-16 shrink-0 items-center gap-2 rounded-2xl border-1 border-light-blue bg-background p-2 pl-3 focus-within:border-primary focus-within:bg-surface"
        >
          <input
            ref={inputRef}
            value={draft}
            onChange={event => state.setDraft(scope, event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();
            }}
            aria-label="데이터에 대해 질문하세요"
            placeholder={
              pendingQuestion ? '답변을 준비하고 있어요...' : '데이터에 대해 질문하세요...'
            }
            disabled={Boolean(pendingQuestion)}
            maxLength={4000}
            className="h-10 min-w-0 flex-1 border-0 bg-transparent text-sm text-text outline-none placeholder:text-disabled disabled:text-disabled"
          />
          <button
            type="submit"
            aria-label="질문 보내기"
            disabled={Boolean(pendingQuestion) || !draft.trim()}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-surface hover:bg-deep-blue disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
          >
            <Send size={15} aria-hidden="true" />
          </button>
        </form>
      </Panel>
      {confirmNewChat && (
        <ConfirmDialog
          title="새로운 대화를 시작할까요?"
          description="현재 대화 내용이 모두 삭제되고 처음 화면으로 돌아갑니다."
          confirmLabel="새 대화 시작"
          onCancel={() => setConfirmNewChat(false)}
          onConfirm={() => {
            state.resetConversation(scope);
            setConfirmNewChat(false);
            inputRef.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}
