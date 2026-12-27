import { useState } from 'react';
import { ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { FaqItem } from '../data/projects';

interface FaqSectionProps {
  faqs: readonly FaqItem[];
  onSaveFaq: (item: FaqItem, isNew: boolean) => void;
  onDeleteFaq: (id: string) => void;
}

export function FaqSection({ faqs, onSaveFaq, onDeleteFaq }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const [editing, setEditing] = useState<{
    id: string;
    question: string;
    answer: string;
    isNew: boolean;
  } | null>(null);
  const [error, setError] = useState<string>('');

  const openNew = () => {
    setError('');
    setEditing({
      id: `faq-${Date.now()}`,
      question: '',
      answer: '',
      isNew: true,
    });
  };

  const openEdit = (item: FaqItem) => {
    setError('');
    setEditing({
      id: item.id,
      question: item.question,
      answer: item.answer,
      isNew: false,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const q = editing.question.trim();
    const a = editing.answer.trim();
    if (!q || !a) {
      setError('Both question and answer are required.');
      return;
    }
    onSaveFaq({ id: editing.id, question: q, answer: a }, editing.isNew);
    setOpenId(editing.id);
    setEditing(null);
    setError('');
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-white/10 bg-black/84 py-20 sm:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-mono-tabular text-accent">03. FAQ</div>
            <h2
              id="faq-heading"
              className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white"
            >
              Frequently asked.
            </h2>
            <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed">
              Honest answers on AI, languages, and how I build. Add or edit entries anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={openNew}
            className="self-start sm:self-auto px-4 py-2.5 border border-white/20 bg-black hover:border-accent hover:text-accent text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add FAQ</span>
          </button>
        </div>

        {/* Accordion list */}
        <div className="border-t border-white/10 divide-y divide-white/10 bg-[#070709]/92">
          {faqs.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="group">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer ring-accent"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono-tabular text-xs text-accent shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-lg sm:text-2xl font-bold text-white group-hover:text-accent transition-colors">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-zinc-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-accent' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-6 pb-6 pl-12 sm:pl-16 space-y-4">
                    <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl whitespace-pre-line">
                      {item.answer}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="text-xs font-mono-tabular text-zinc-400 hover:text-accent flex items-center gap-1 cursor-pointer ring-accent"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {faqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFaq(item.id);
                            if (openId === item.id) setOpenId(null);
                          }}
                          className="text-xs font-mono-tabular text-zinc-500 hover:text-red-400 flex items-center gap-1 cursor-pointer ring-accent"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit FAQ Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="faq-editor-title"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#09090b] border border-white/15 p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
              <h3 id="faq-editor-title" className="font-display text-xl font-bold text-white">
                {editing.isNew ? 'Add FAQ Entry' : 'Edit FAQ Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close FAQ editor"
                className="text-zinc-400 hover:text-white p-1 cursor-pointer ring-accent"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs text-zinc-400">Question</span>
              <input
                type="text"
                value={editing.question}
                onChange={(e) => setEditing({ ...editing, question: e.target.value })}
                placeholder="e.g. What's next?"
                className="w-full h-11 bg-black border border-white/15 focus:border-accent px-3.5 text-sm text-white outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs text-zinc-400">Answer</span>
              <textarea
                rows={5}
                value={editing.answer}
                onChange={(e) => setEditing({ ...editing, answer: e.target.value })}
                placeholder="Write your full uncensored answer..."
                className="w-full bg-black border border-white/15 focus:border-accent p-3.5 text-sm text-white outline-none leading-relaxed resize-y"
              />
            </label>

            {error && (
              <p role="alert" className="text-xs text-red-400">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-zinc-300 border border-white/15 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-accent px-5 py-2 text-xs font-semibold cursor-pointer ring-accent"
              >
                Save FAQ
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
