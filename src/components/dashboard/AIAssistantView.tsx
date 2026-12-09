import React, { useMemo, useRef, useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const SUGGESTED_PROMPTS = [
  'Which subjects need attention?',
  "Plan today's study session",
  'How can I fix my attendance?',
];

export function AIAssistantView() {
  const {
    role,
    activeStudent,
    attendanceTarget,
    chatMessages,
    setChatMessages,
    globalSearch,
  } = useGlademic();

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const lowAttendanceSubjects = useMemo(
    () =>
      (activeStudent?.subjects ?? []).filter(
        (s) => s.total > 0 && Math.round((s.present / s.total) * 100) < attendanceTarget
      ),
    [activeStudent?.subjects, attendanceTarget]
  );

  const suggestedPlan = useMemo(() => {
    const assignments = activeStudent?.assignments ?? [];
    const subs = activeStudent?.subjects ?? [];
    const overdue = assignments.filter((a) => a.status === 'Overdue');
    const pending = assignments.filter((a) => a.status === 'Pending');
    const items = [...overdue, ...pending].slice(0, 3);
    if (items.length > 0) {
      return items.map((item, idx) => ({
        id: item.id,
        title: `${idx + 1}. ${item.subject}`,
        detail: `${
          item.status === 'Overdue' ? 'Complete overdue ' : 'Prepare '
        }${item.title} (${idx === 1 ? '60 min' : idx === 0 ? '45 min' : '30 min'})`,
      }));
    }
    return subs.slice(0, 2).map((s, idx) => ({
      id: `plan-${idx + 1}`,
      title: `${idx + 1}. ${s.name}`,
      detail: `Review core concepts and practice problems (${idx === 0 ? '45 min' : '30 min'})`,
    }));
  }, [activeStudent?.assignments, activeStudent?.subjects]);

  const filteredMessages = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return chatMessages;
    return chatMessages.filter((m) => m.text.toLowerCase().includes(q));
  }, [chatMessages, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    const userMsgId = `u-${Date.now()}`;
    const nextHistory = chatMessages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        text: m.text,
      }));

    setChatMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', label: 'You', text: trimmed },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          role: role || 'student',
          studentName: activeStudent.name,
          subjects: activeStudent.subjects,
          assignments: activeStudent.assignments,
          weeklyHours: activeStudent.weeklyHours,
          history: nextHistory,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };

      if (!response.ok || !data.reply) {
        const errMessage =
          data.error || 'Unable to reach the AI Study Assistant right now.';
        setChatMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            label: 'Assistant Error',
            text: errMessage,
            isError: true,
          },
        ]);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            label: 'GLADEMIC Study Assistant',
            text: data.reply!,
          },
        ]);
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          label: 'Connection Error',
          text: 'Network error while contacting the study assistant. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      window.setTimeout(() => {
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            AI Study Assistant
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            {role === 'mentor'
              ? `Inspecting ${activeStudent.name}'s study planner, low-attendance alerts, and coursework priorities`
              : 'Your Academics. Your Growth. Your GLA Journey.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-[#24466F] text-[#DCE5F2] border border-[#A9C6E5]/30 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-sm shrink-0 self-start sm:self-auto whitespace-nowrap">
          Live Academic Context · {activeStudent.name}
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Conversational Study Assistant (7 cols) */}
        <section className="glademic-card glademic-card-primary lg:col-span-7 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={4} />
          <header className="flex items-center justify-between border-b border-[#A9C6E5]/25 dark:border-[#304563] pb-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-[#365F8B] dark:bg-[#172D50] text-[#A9C6E5] dark:text-white flex items-center justify-center shrink-0">
                <MaterialIcon name="auto_awesome" className="text-title-lg" />
              </div>
              <div>
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  GLADEMIC Study Planner
                </h2>
                <p className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  {role === 'mentor'
                    ? `Recommendations grounded in ${activeStudent.name}'s 8 official subjects`
                    : 'Personalized recommendations grounded in your 8 official subjects'}
                </p>
              </div>
            </div>
          </header>

          {/* Chat Thread */}
          <div className="flex flex-col gap-gutter-sm max-h-[420px] overflow-y-auto pr-1">
            {filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-gutter-md rounded-md border ${
                  msg.isError
                    ? 'bg-[#C65353]/25 border-[#FFB4B4]/40 text-white dark:bg-[#FEF2F2] dark:border-[#FCA5A5]'
                    : msg.sender === 'user'
                    ? 'bg-[#365F8B] dark:bg-[#172D50] border-[#A9C6E5]/35 dark:border-[#172D50] dark:text-white ml-8'
                    : 'glademic-card-nested'
                }`}
              >
                <p
                  className={`font-label text-label-sm mb-gutter-xs ${
                    msg.isError
                      ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                      : msg.sender === 'user'
                      ? 'text-[#A9C6E5] dark:text-[#A9C6E5]'
                      : 'text-[#A9C6E5] dark:text-[#76A9E0]'
                  }`}
                >
                  {msg.label}
                </p>
                <p className="font-body text-body-md text-white dark:text-[#F2F5FA] whitespace-pre-line">
                  {msg.text}
                </p>
              </div>
            ))}

            {isLoading && (
              <div className="p-gutter-md rounded-md glademic-card-nested border">
                <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#76A9E0] mb-gutter-xs">
                  GLADEMIC Study Assistant
                </p>
                <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Analyzing attendance, marks, and pending deadlines...
                </p>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Suggested Prompts */}
          <div className="flex flex-wrap gap-gutter-xs">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading}
                onClick={() => sendQuestion(prompt)}
                className="px-gutter-sm py-gutter-xs rounded-full glademic-card-nested border text-[#DCE5F2] hover:bg-[#7CA9DB] hover:text-[#172D50] dark:text-[#172D50] dark:hover:bg-[#172D50] dark:hover:text-white font-label text-label-sm transition-colors duration-150 disabled:opacity-50 whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder={
                role === 'mentor'
                  ? `Ask about ${activeStudent.name}'s 8 GLA subjects or deadlines...`
                  : 'Ask about your 8 GLA subjects or deadlines...'
              }
              className="flex-1 rounded border glademic-card-input px-gutter-md py-gutter-sm font-body text-body-md"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150 shrink-0 disabled:opacity-50"
            >
              {isLoading ? 'Sending...' : 'Send'}
            </button>
          </form>
        </section>

        {/* Priority Insights (5 cols) */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={1} />
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Low Attendance Alerts
            </h2>
            {lowAttendanceSubjects.length === 0 ? (
              <div className="p-gutter-sm rounded bg-[#7CA9DB]/20 border border-[#A9C6E5]/40 text-white dark:bg-[#EEF4FB] dark:border-[#7CA9DB]/50 dark:text-[#172D50] font-body text-body-sm">
                All 8 official subjects are at or above the {attendanceTarget}% target.
              </div>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {lowAttendanceSubjects.map((sub) => {
                  const pct =
                    sub.total > 0 ? Math.round((sub.present / sub.total) * 100) : 0;
                  return (
                    <li
                      key={sub.id}
                      className="p-gutter-sm rounded bg-[#C65353]/25 border border-[#FFB4B4]/40 dark:bg-[#FEF2F2] dark:border-[#FCA5A5] flex items-center justify-between gap-gutter-sm"
                    >
                      <span className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                        {sub.name}
                      </span>
                      <span className="font-label text-label-sm text-[#FFB4B4] dark:text-[#FCA5A5] tabular-nums shrink-0">
                        {pct}% / {attendanceTarget}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} />
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Suggested Study Plan
            </h2>
            <ul className="flex flex-col gap-gutter-sm">
              {suggestedPlan.map((step) => (
                <li
                  key={step.id}
                  className="p-gutter-sm rounded glademic-card-nested border"
                >
                  <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                    {step.title}
                  </p>
                  <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                    {step.detail}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
