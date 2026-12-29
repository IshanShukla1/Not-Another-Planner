import { useEffect, useState } from 'react';
import { ArrowRight, Mic, Plus } from 'lucide-react';
import { db, createId } from '../../db/database';
import { EVENT_CATEGORY_COLORS } from '../../db/seedData';
import { parseQuickText } from '../../lib/nlpParser';
import { formatMinutesInput } from '../../lib/dates';
import { useToast } from '../../components/ui/ToastProvider';

interface ClearYourHeadCardProps {
  initialText: string;
  todayKey: string;
}

const EXAMPLE_CHIPS = ['call Mom sat 10am', 'walk every day 6pm'];

export function ClearYourHeadCard({ initialText, todayKey }: ClearYourHeadCardProps) {
  const [text, setText] = useState(initialText);
  const [listening, setListening] = useState(false);
  const { pushToast } = useToast();

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  const persistDraft = async (next: string) => {
    setText(next);
    await db.quickCaptureDraft.put({
      id: 'default',
      text: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSortIt = async () => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      pushToast({ text: 'Type a thought or task first — one per line.', variant: 'default' });
      return;
    }

    const nowIso = new Date().toISOString();
    let eventsAdded = 0;
    let tasksAdded = 0;
    let notesAdded = 0;

    for (const line of lines) {
      const parsed = parseQuickText(line, todayKey);
      if (parsed.kind === 'event') {
        await db.calendarEvents.add({
          id: createId('evt'),
          title: parsed.title,
          description: `Captured from Clear Your Head: "${line}"`,
          date: parsed.date || todayKey,
          startMinutes: parsed.startMinutes ?? 9 * 60,
          durationMinutes: parsed.durationMinutes ?? 60,
          allDay: false,
          category: /gym|walk|run|pilates|workout|dentist/i.test(parsed.title) ? 'health' : /call|dinner|lunch|date/i.test(parsed.title) ? 'social' : 'focus',
          color: /gym|walk|run|pilates|workout|dentist/i.test(parsed.title)
            ? EVENT_CATEGORY_COLORS.health
            : /call|dinner|lunch|date/i.test(parsed.title)
              ? EVENT_CATEGORY_COLORS.social
              : EVENT_CATEGORY_COLORS.focus,
          repeatDays: parsed.repeatDays ?? [],
          completed: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        // If it falls today, also mirror into Today's Plan for seamless visibility
        if (parsed.date === todayKey || (parsed.repeatDays && parsed.repeatDays.includes(new Date().getDay()))) {
          await db.tasks.add({
            id: createId('tsk'),
            title: parsed.title,
            description: parsed.repeatDays?.length ? `${parsed.durationMinutes ?? 60} min · repeats` : `${parsed.durationMinutes ?? 60} min`,
            bucket: 'plan',
            date: todayKey,
            time: formatMinutesInput(parsed.startMinutes ?? 9 * 60),
            durationMinutes: parsed.durationMinutes ?? 60,
            priority: 'medium',
            category: 'Scheduled',
            completed: false,
            sortOrder: Date.now() % 10000,
            createdAt: nowIso,
          });
        }
        eventsAdded += 1;
      } else if (parsed.kind === 'note') {
        await db.notes.add({
          id: createId('note'),
          title: parsed.title.slice(0, 60),
          content: parsed.title,
          category: 'Captured',
          pinned: false,
          archived: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        notesAdded += 1;
      } else {
        await db.tasks.add({
          id: createId('tsk'),
          title: parsed.title,
          bucket: parsed.date === todayKey ? 'plan' : 'list',
          date: parsed.date === todayKey ? todayKey : undefined,
          priority: 'medium',
          category: 'Inbox',
          completed: false,
          sortOrder: Date.now() % 10000,
          createdAt: nowIso,
        });
        tasksAdded += 1;
      }
    }

    await persistDraft('');
    const parts: string[] = [];
    if (eventsAdded) parts.push(`${eventsAdded} event${eventsAdded > 1 ? 's' : ''}`);
    if (tasksAdded) parts.push(`${tasksAdded} task${tasksAdded > 1 ? 's' : ''}`);
    if (notesAdded) parts.push(`${notesAdded} note${notesAdded > 1 ? 's' : ''}`);
    pushToast({
      text: `Sorted into ${parts.join(', ')}.`,
      variant: 'success',
    });
  };

  const handleVoice = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      pushToast({ text: 'Voice dictation is not supported in this browser. Type thoughts directly!', variant: 'default' });
      return;
    }
    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      })();
      rec.lang = 'en-US';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          void persistDraft(text ? `${text.trimEnd()}\n${transcript}` : transcript);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <section className="nap-card flex flex-col p-4 min-h-[172px]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
          </span>
          Clear Your Head
        </div>
        <span className="text-[11px] text-[var(--nap-text-muted)]">one thought per line</span>
      </div>

      <textarea
        value={text}
        onChange={(e) => void persistDraft(e.target.value)}
        placeholder={'dentist tue 4pm\ngym every mon wed fri 7am\nbuy flowers'}
        aria-label="Clear your head quick capture"
        className="nap-pill-input w-full flex-1 resize-none rounded-xl px-3 py-2 text-xs sm:text-[13px] leading-relaxed placeholder:text-[#5B7467] min-h-[76px]"
      />

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleVoice}
            title="Dictate thought"
            aria-label="Dictate thought"
            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all cursor-pointer ${
              listening
                ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)]/30 text-[var(--nap-text-main)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.6)]'
                : 'border-white/12 bg-white/5 text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] hover:border-[var(--nap-accent)]/35'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
          </button>
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void persistDraft(text ? `${text.trimEnd()}\n${chip}` : chip)}
              className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[var(--nap-text-secondary)] hover:border-[var(--nap-accent)]/35 hover:text-[#E5F3E9] cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleSortIt()}
          className="nap-glow-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs cursor-pointer"
        >
          <span>Sort it</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
