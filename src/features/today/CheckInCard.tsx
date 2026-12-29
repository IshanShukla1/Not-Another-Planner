import { Activity } from 'lucide-react';
import { db } from '../../db/database';

interface CheckInCardProps {
  dateKey: string;
  mood: number | null;
  energy: number | null;
}

const MOODS = [
  { value: 1, label: 'Rough' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Great' },
];

const ENERGIES = [
  { value: 1, label: 'Empty' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Full' },
];

function SignalBars({ level, active }: { level: number; active: boolean }) {
  return (
    <div className="flex items-end justify-center gap-[2px] h-3.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((bar) => (
        <span
          key={bar}
          style={{ height: `${bar * 2.6 + 1}px` }}
          className={`w-[2.5px] rounded-full transition-colors ${
            bar <= level
              ? active
                ? 'bg-[#071B14]'
                : 'bg-[#91F0A9]'
              : active
                ? 'bg-[#071B14]/25'
                : 'bg-white/20'
          }`}
        />
      ))}
    </div>
  );
}

export function CheckInCard({ dateKey, mood, energy }: CheckInCardProps) {
  const save = async (nextMood: number | null, nextEnergy: number | null) => {
    await db.checkIns.put({
      date: dateKey,
      mood: nextMood,
      energy: nextEnergy,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="nap-card flex flex-col justify-between p-4 min-h-[186px]">
      <div className="nap-card-label mb-2">
        <span className="nap-icon-badge">
          <Activity className="h-3 w-3 stroke-[2.5]" />
        </span>
        Check-In
      </div>

      <div className="space-y-3 flex-1 flex flex-col justify-center">
        <div>
          <div className="text-[11px] font-medium text-[#8DA899] mb-1.5">Mood</div>
          <div className="grid grid-cols-5 gap-1">
            {MOODS.map((m) => {
              const active = mood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void save(active ? null : m.value, energy)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EEF5EE] bg-[#91F0A9] text-[#061A11] shadow-[0_0_16px_rgba(145,240,169,0.55)]'
                      : 'border-white/10 bg-white/[0.03] text-[#9BAFA3] hover:border-[#55D98A]/35 hover:text-[#F0F6EF]'
                  }`}
                >
                  <SignalBars level={m.value} active={active} />
                  <span className="text-[9px] font-semibold leading-none">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-[#8DA899] mb-1.5">Energy</div>
          <div className="grid grid-cols-5 gap-1">
            {ENERGIES.map((e) => {
              const active = energy === e.value;
              return (
                <button
                  key={e.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void save(mood, active ? null : e.value)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EEF5EE] bg-[#91F0A9] text-[#061A11] shadow-[0_0_16px_rgba(145,240,169,0.55)]'
                      : 'border-white/10 bg-white/[0.03] text-[#9BAFA3] hover:border-[#55D98A]/35 hover:text-[#F0F6EF]'
                  }`}
                >
                  <SignalBars level={e.value} active={active} />
                  <span className="text-[9px] font-semibold leading-none">{e.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
