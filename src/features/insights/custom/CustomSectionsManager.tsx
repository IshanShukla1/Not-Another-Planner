import { useState } from 'react';
import { Archive, ChevronRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { db, createId } from '../../../db/database';
import { CUSTOM_ICON_KEYS, TRACKER_TEMPLATES } from '../../../lib/insightsAnalytics';
import type { ActivityTrackerType, CustomSection, CustomTrackerDef } from '../../../types/models';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { useToast } from '../../../components/ui/ToastProvider';
import { ArtMindMap } from '../../../components/art/Illustrations';
import { resolveSectionIcon } from '../shared/sectionIcons';

interface CustomSectionsManagerProps {
  sections: CustomSection[];
  onOpenSection: (id: string) => void;
}

export function CustomSectionsManager({
  sections,
  onOpenSection,
}: CustomSectionsManagerProps) {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<string>('camera');
  const [selectedTypes, setSelectedTypes] = useState<ActivityTrackerType[]>(['session', 'journal']);
  const [customLabels, setCustomLabels] = useState<Record<string, string>>({});
  const [customUnits, setCustomUnits] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<CustomSection | null>(null);
  const { pushToast } = useToast();

  const toggleType = (type: ActivityTrackerType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const resetWizard = () => {
    setName('');
    setDescription('');
    setIcon('camera');
    setSelectedTypes(['session', 'journal']);
    setCustomLabels({});
    setCustomUnits({});
    setWizardOpen(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || selectedTypes.length === 0) return;
    const nowIso = new Date().toISOString();

    const trackers: CustomTrackerDef[] = selectedTypes.map((type) => {
      const tpl = TRACKER_TEMPLATES.find((t) => t.type === type)!;
      return {
        id: createId('trk'),
        label: customLabels[type]?.trim() || tpl.label,
        type,
        unit: customUnits[type]?.trim() || tpl.defaultUnit,
      };
    });

    const id = createId('csec');
    await db.customSections.add({
      id,
      name: cleanName,
      description: description.trim(),
      icon,
      enabled: true,
      archived: false,
      trackers,
      sortOrder: sections.length,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    pushToast({ text: `Created "${cleanName}" section.`, variant: 'success' });
    resetWizard();
    onOpenSection(id);
  };

  const toggleEnabled = async (section: CustomSection) => {
    await db.customSections.update(section.id, {
      enabled: !section.enabled,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleArchive = async (section: CustomSection) => {
    const nextArchived = !section.archived;
    await db.customSections.update(section.id, {
      archived: nextArchived,
      enabled: nextArchived ? false : true,
      updatedAt: new Date().toISOString(),
    });
    pushToast({
      text: nextArchived
        ? `Archived "${section.name}". All historical logs are preserved.`
        : `Restored "${section.name}".`,
      variant: 'success',
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const snap = deleteTarget;
    await db.customSections.delete(snap.id);
    setDeleteTarget(null);
    pushToast({
      text: `Removed "${snap.name}".`,
      variant: 'undo',
      onUndo: async () => {
        await db.customSections.put(snap);
      },
    });
  };

  const visibleSections = sections.filter((s) => (showArchived ? s.archived : !s.archived));
  const archivedCount = sections.filter((s) => s.archived).length;

  return (
    <div className="space-y-3">
      <section className="nap-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--nap-text-main)]">
            Custom Sections
          </h2>
          <p className="text-xs text-[var(--nap-text-secondary)]">
            Build tailored spaces (Photography, Music, Coding, Journaling...) with automatic history, charts, and notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                showArchived
                  ? 'border-[#EAB4BF]/40 bg-[#EAB4BF]/15 text-[#EAB4BF]'
                  : 'border-white/12 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              {showArchived ? 'Showing Archived' : `Archived (${archivedCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="nap-glow-btn inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Your Own Section
          </button>
        </div>
      </section>

      {visibleSections.length === 0 ? (
        <section className="nap-card p-10 flex flex-col items-center text-center gap-3">
          <ArtMindMap className="w-32 h-22 opacity-85" />
          <div className="text-sm font-medium text-[var(--nap-text-secondary)]">
            {showArchived ? 'No archived sections.' : 'No custom sections yet.'}
          </div>
          <p className="mx-auto max-w-md text-xs text-[var(--nap-text-muted)]">
            Pick a name, an icon, and tracking templates like sessions, counts, durations, ratings, or journal entries — charts are generated automatically from your logs.
          </p>
          {!showArchived && (
            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[var(--nap-text-main)] hover:border-white/25 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create your first section
            </button>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleSections.map((sec) => {
            const Icon = resolveSectionIcon(sec.icon);
            return (
              <div key={sec.id} className="nap-card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="nap-icon-badge h-8 w-8 shrink-0">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--nap-text-main)] truncate">
                        {sec.name}
                      </h3>
                      <p className="text-[11px] text-[var(--nap-text-muted)] truncate">
                        {sec.trackers.length} tracker{sec.trackers.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleEnabled(sec)}
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                      sec.enabled
                        ? 'border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/15 text-[var(--nap-accent-bright)]'
                        : 'border-white/15 text-[var(--nap-text-muted)]'
                    }`}
                  >
                    {sec.enabled ? 'On' : 'Off'}
                  </button>
                </div>

                {sec.description && (
                  <p className="text-xs text-[var(--nap-text-secondary)] line-clamp-2">
                    {sec.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1">
                  {sec.trackers.map((t) => (
                    <span
                      key={t.id}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-[var(--nap-text-secondary)]"
                    >
                      {t.label}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void toggleArchive(sec)}
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] cursor-pointer"
                    >
                      {sec.archived ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" />
                          Archive
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sec)}
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                  {!sec.archived && (
                    <button
                      type="button"
                      onClick={() => onOpenSection(sec.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--nap-accent)]/15 border border-[var(--nap-accent-bright)]/35 px-3 py-1 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/25 cursor-pointer"
                    >
                      Open
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Creation Wizard Modal (accessible Radix focus-trapped dialog) */}
      <ModalDialog
        open={wizardOpen}
        onOpenChange={(next) => {
          if (!next) resetWizard();
        }}
        title="Create Your Own Section"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                  Section Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Photography, Guitar, Writing"
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                  Short Description
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What do you want to track here?"
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Curated icon picker */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                Icon
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {CUSTOM_ICON_KEYS.map((key) => {
                  const Icon = resolveSectionIcon(key);
                  const active = icon === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setIcon(key)}
                      aria-label={key}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer transition-all ${
                        active
                          ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
                          : 'border-white/10 bg-black/20 text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Predefined Tracking Templates */}
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">
                Tracking Templates (pick at least one)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TRACKER_TEMPLATES.map((tpl) => {
                  const selected = selectedTypes.includes(tpl.type);
                  return (
                    <div
                      key={tpl.type}
                      className={`rounded-xl border p-3 transition-all ${
                        selected
                          ? 'border-[var(--nap-accent-bright)]/55 bg-[var(--nap-accent)]/10'
                          : 'border-white/10 bg-black/20'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleType(tpl.type)}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--nap-text-main)]">
                            {tpl.label}
                          </span>
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              selected ? 'bg-[var(--nap-accent-bright)]' : 'bg-white/20'
                            }`}
                          />
                        </div>
                        <p className="mt-0.5 text-[10px] text-[var(--nap-text-muted)]">
                          {tpl.description}
                        </p>
                      </button>

                      {selected && (
                        <div className="mt-2 flex gap-1.5">
                          <input
                            value={customLabels[tpl.type] ?? ''}
                            onChange={(e) =>
                              setCustomLabels((prev) => ({ ...prev, [tpl.type]: e.target.value }))
                            }
                            placeholder={`Label (${tpl.label})`}
                            className="nap-pill-input flex-1 rounded-lg px-2 py-1 text-[11px]"
                          />
                          {tpl.type === 'count' && (
                            <input
                              value={customUnits[tpl.type] ?? ''}
                              onChange={(e) =>
                                setCustomUnits((prev) => ({ ...prev, [tpl.type]: e.target.value }))
                              }
                              placeholder="unit"
                              className="nap-pill-input w-16 rounded-lg px-2 py-1 text-[11px]"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={resetWizard}
                className="rounded-xl border border-white/12 px-4 py-2 text-xs text-[var(--nap-text-main)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim() || selectedTypes.length === 0}
                className="nap-glow-btn rounded-xl px-5 py-2 text-xs disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Create Section
              </button>
            </div>
          </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This removes the custom section configuration. Historical log entries remain stored in backups unless you wipe all data."
        confirmLabel="Delete Section"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
