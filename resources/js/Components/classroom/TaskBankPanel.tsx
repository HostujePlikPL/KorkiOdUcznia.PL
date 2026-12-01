import {
    BookMarked,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    ImagePlus,
    Lightbulb,
    Plus,
    Presentation,
    Save,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { csrfFetch } from '@/lib/csrf';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';

export interface PreparedTaskItem {
    id: string;
    title: string;
    content: string;
    hint?: string | null;
    answer?: string | null;
    image_url?: string | null;
    difficulty?: string | null;
    done?: boolean;
}

export interface TaskSetItem {
    id: number;
    subject_id: number | null;
    subject_name: string;
    title: string;
    level: string;
    category: string;
    description: string | null;
    tasks: PreparedTaskItem[];
    is_mine: boolean;
}

interface TaskBankPanelProps {
    token: string;
    isTutor: boolean;
    boardLocked: boolean;
    preparedTasks: PreparedTaskItem[];
    taskSets: TaskSetItem[];
    onUpdatePreparedTasks: (tasks: PreparedTaskItem[]) => void;
    onSendTaskToBoard: (task: PreparedTaskItem) => void;
    onUploadTaskImage: (file: File) => Promise<string | null>;
    onTaskSetCreated: (newSet: TaskSetItem) => void;
}

export function TaskBankPanel({
    token,
    isTutor,
    boardLocked,
    preparedTasks,
    taskSets,
    onUpdatePreparedTasks,
    onSendTaskToBoard,
    onUploadTaskImage,
    onTaskSetCreated,
}: TaskBankPanelProps) {
    const [subTab, setSubTab] = useState<'lesson' | 'sets'>('lesson');
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [expandedHintIds, setExpandedHintIds] = useState<Record<string, boolean>>({});
    const [expandedSetId, setExpandedSetId] = useState<number | null>(taskSets[0]?.id ?? null);
    const [searchSet, setSearchSet] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);
    const [savingSet, setSavingSet] = useState(false);
    const [saveSetTitle, setSaveSetTitle] = useState('');

    const [draftTitle, setDraftTitle] = useState('');
    const [draftContent, setDraftContent] = useState('');
    const [draftHint, setDraftHint] = useState('');
    const [draftAnswer, setDraftAnswer] = useState('');
    const [draftDifficulty, setDraftDifficulty] = useState('srednie');
    const [draftImageUrl, setDraftImageUrl] = useState('');

    async function handleTaskImageUpload(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingImage(true);
        const url = await onUploadTaskImage(file);
        if (url) {
            setDraftImageUrl(url);
        }
        setUploadingImage(false);
        e.target.value = '';
    }

    function handleAddCustomTask(e: FormEvent) {
        e.preventDefault();
        if (!draftTitle.trim() || !draftContent.trim()) return;
        const newTask: PreparedTaskItem = {
            id: `pt-${Date.now()}`,
            title: draftTitle.trim(),
            content: draftContent.trim(),
            hint: draftHint.trim() || null,
            answer: draftAnswer.trim() || null,
            image_url: draftImageUrl || null,
            difficulty: draftDifficulty,
            done: false,
        };
        onUpdatePreparedTasks([...preparedTasks, newTask]);
        setDraftTitle('');
        setDraftContent('');
        setDraftHint('');
        setDraftAnswer('');
        setDraftImageUrl('');
        setShowCreateForm(false);
    }

    function addTasksFromSet(tasksToAdd: PreparedTaskItem[]) {
        const existingIds = new Set(preparedTasks.map((t) => t.id));
        const clones = tasksToAdd
            .filter((t) => !existingIds.has(t.id))
            .map((t) => ({ ...t, done: false }));
        if (clones.length === 0) return;
        onUpdatePreparedTasks([...preparedTasks, ...clones]);
        setSubTab('lesson');
    }

    function toggleTaskDone(id: string) {
        if (!isTutor && boardLocked) return;
        onUpdatePreparedTasks(
            preparedTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
        );
    }

    function removeTask(id: string) {
        if (!isTutor) return;
        onUpdatePreparedTasks(preparedTasks.filter((t) => t.id !== id));
    }

    async function handleSaveAsTaskSet(e: FormEvent) {
        e.preventDefault();
        if (!isTutor || !saveSetTitle.trim() || preparedTasks.length === 0) return;
        setSavingSet(true);
        try {
            const res = await csrfFetch(route('classroom.task-sets.store', token, false), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    title: saveSetTitle.trim(),
                    level: 'szkola_srednia',
                    category: 'Zbiór lekcyjny',
                    tasks: preparedTasks.map((t) => ({
                        id: t.id,
                        title: t.title,
                        content: t.content,
                        hint: t.hint ?? null,
                        answer: t.answer ?? null,
                    })),
                }),
            });
            if (res.ok) {
                const json = await res.json();
                if (json.taskSet) {
                    onTaskSetCreated(json.taskSet);
                    setSaveSetTitle('');
                    setSubTab('sets');
                }
            }
        } finally {
            setSavingSet(false);
        }
    }

    const filteredSets = taskSets.filter((s) => {
        if (!searchSet.trim()) return true;
        const q = searchSet.toLowerCase();
        return (
            s.title.toLowerCase().includes(q) ||
            s.subject_name.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q)
        );
    });

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3 flex-1 overflow-y-auto">
            {/* Sub-zakładki: Zadania na lekcji vs Gotowe zbiory */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                <button
                    type="button"
                    onClick={() => setSubTab('lesson')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        subTab === 'lesson' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                >
                    <Sparkles className="h-3.5 w-3.5" />
                    Zadania ({preparedTasks.length})
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab('sets')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        subTab === 'sets' ? 'bg-[#7C3AED] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                >
                    <BookMarked className="h-3.5 w-3.5" />
                    Zbiory ({taskSets.length})
                </button>
            </div>

            {subTab === 'lesson' && (
                <div className="space-y-3">
                    {isTutor && (
                        <div className="flex flex-wrap gap-2">
                            <Button
                                size="sm"
                                variant={showCreateForm ? 'outline' : 'secondary'}
                                className={showCreateForm ? 'bg-slate-800 border-slate-700 text-slate-200' : ''}
                                onClick={() => setShowCreateForm(!showCreateForm)}
                                icon={<Plus className="h-3.5 w-3.5" />}
                            >
                                {showCreateForm ? 'Ukryj formularz' : 'Naszykuj zadanie'}
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                                onClick={() => setSubTab('sets')}
                                icon={<BookMarked className="h-3.5 w-3.5" />}
                            >
                                Z gotowych zbiorów
                            </Button>
                        </div>
                    )}

                    {isTutor && showCreateForm && (
                        <form onSubmit={handleAddCustomTask} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                            <input
                                type="text"
                                value={draftTitle}
                                onChange={(e) => setDraftTitle(e.target.value)}
                                placeholder="Tytuł zadania (np. Równanie z parametrem)"
                                required
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C3AED]"
                            />
                            <textarea
                                value={draftContent}
                                onChange={(e) => setDraftContent(e.target.value)}
                                placeholder="Treść zadania dla ucznia..."
                                required
                                rows={3}
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C3AED]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="text"
                                    value={draftHint}
                                    onChange={(e) => setDraftHint(e.target.value)}
                                    placeholder="Wskazówka (opcjonalnie)"
                                    className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
                                />
                                <select
                                    value={draftDifficulty}
                                    onChange={(e) => setDraftDifficulty(e.target.value)}
                                    className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-white"
                                >
                                    <option value="latwe">Poziom: Łatwe</option>
                                    <option value="srednie">Poziom: Średnie</option>
                                    <option value="trudne">Poziom: Trudne</option>
                                </select>
                            </div>
                            <input
                                type="text"
                                value={draftAnswer}
                                onChange={(e) => setDraftAnswer(e.target.value)}
                                placeholder="Klucz odpowiedzi (widoczny tylko dla korepetytora)"
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
                            />

                            <div className="flex items-center justify-between gap-2 pt-1">
                                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer">
                                    <ImagePlus className="h-3.5 w-3.5 text-[#2563EB]" />
                                    {uploadingImage ? 'Wgrywam...' : draftImageUrl ? 'Zmień zdjęcie' : 'Dołącz zdjęcie'}
                                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleTaskImageUpload} className="hidden" />
                                </label>
                                <Button type="submit" size="sm" variant="success">
                                    Dodaj do lekcji
                                </Button>
                            </div>
                            {draftImageUrl && (
                                <img src={draftImageUrl} alt="Podgląd zadania" className="max-h-24 rounded-lg border border-slate-700" />
                            )}
                        </form>
                    )}

                    {preparedTasks.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
                            {isTutor
                                ? 'Brak naszykowanych zadań. Dodaj własne zadanie lub załaduj z gotowych zbiorów.'
                                : 'Korepetytor nie udostępnił jeszcze zadań na tę lekcję.'}
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {preparedTasks.map((task) => {
                                const hintOpen = Boolean(expandedHintIds[task.id]);
                                return (
                                    <div
                                        key={task.id}
                                        className={`p-3 rounded-xl border space-y-2 ${
                                            task.done
                                                ? 'bg-emerald-950/20 border-emerald-800/50'
                                                : 'bg-slate-950/80 border-slate-800'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() => toggleTaskDone(task.id)}
                                                className="flex items-start gap-2 text-left min-w-0"
                                            >
                                                <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${task.done ? 'text-[#10B981]' : 'text-slate-600'}`} />
                                                <span className={`text-xs font-extrabold ${task.done ? 'line-through text-slate-400' : 'text-white'}`}>
                                                    {task.title}
                                                </span>
                                            </button>
                                            {task.difficulty && (
                                                <Badge variant={task.difficulty === 'trudne' ? 'danger' : task.difficulty === 'latwe' ? 'success' : 'primary'}>
                                                    {task.difficulty}
                                                </Badge>
                                            )}
                                        </div>

                                        <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">{task.content}</p>

                                        {task.image_url && (
                                            <img src={task.image_url} alt={task.title} className="max-h-36 rounded-lg border border-slate-700 object-contain bg-white" />
                                        )}

                                        {task.hint && (
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedHintIds((p) => ({ ...p, [task.id]: !p[task.id] }))}
                                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                                                >
                                                    <Lightbulb className="h-3.5 w-3.5" />
                                                    {hintOpen ? 'Ukryj wskazówkę' : 'Pokaż wskazówkę'}
                                                </button>
                                                {hintOpen && (
                                                    <p className="mt-1 p-2 rounded-lg bg-amber-950/30 border border-amber-800/40 text-[11px] text-amber-200">
                                                        {task.hint}
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {isTutor && task.answer && (
                                            <p className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-emerald-300">
                                                <strong>Klucz (tylko korepetytor):</strong> {task.answer}
                                            </p>
                                        )}

                                        {isTutor && (
                                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                                                <Button
                                                    size="sm"
                                                    variant="primary"
                                                    onClick={() => onSendTaskToBoard(task)}
                                                    icon={<Presentation className="h-3.5 w-3.5" />}
                                                >
                                                    Wrzuć na tablicę
                                                </Button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeTask(task.id)}
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40"
                                                    title="Usuń zadanie z lekcji"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {isTutor && preparedTasks.length > 0 && (
                        <form onSubmit={handleSaveAsTaskSet} className="pt-2 border-t border-slate-800 flex gap-1.5">
                            <input
                                type="text"
                                value={saveSetTitle}
                                onChange={(e) => setSaveSetTitle(e.target.value)}
                                placeholder="Zapisz te zadania jako własny zbiór..."
                                className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
                            />
                            <Button type="submit" size="sm" variant="outline" loading={savingSet} className="bg-slate-800 border-slate-700 text-slate-200" icon={<Save className="h-3.5 w-3.5" />}>
                                Zapisz zbiór
                            </Button>
                        </form>
                    )}
                </div>
            )}

            {subTab === 'sets' && (
                <div className="space-y-2.5">
                    <input
                        type="text"
                        value={searchSet}
                        onChange={(e) => setSearchSet(e.target.value)}
                        placeholder="Szukaj zbioru zadań lub przedmiotu..."
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C3AED]"
                    />

                    {filteredSets.map((set) => {
                        const open = expandedSetId === set.id;
                        return (
                            <div key={set.id} className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setExpandedSetId(open ? null : set.id)}
                                    className="w-full p-3 text-left flex items-start justify-between gap-2 hover:bg-slate-800/40 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                            <Badge variant="primary">{set.subject_name}</Badge>
                                            <span className="text-[10px] text-slate-400">{set.tasks.length} zadań</span>
                                            {set.is_mine && <Badge variant="secondary">Własny</Badge>}
                                        </div>
                                        <p className="text-xs font-extrabold text-white">{set.title}</p>
                                        {set.description && <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{set.description}</p>}
                                    </div>
                                    {open ? <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                                </button>

                                {open && (
                                    <div className="px-3 pb-3 pt-1 border-t border-slate-800 space-y-2">
                                        {isTutor && (
                                            <Button
                                                size="sm"
                                                variant="success"
                                                className="w-full"
                                                onClick={() => addTasksFromSet(set.tasks)}
                                                icon={<Plus className="h-3.5 w-3.5" />}
                                            >
                                                Dodaj cały zbiór ({set.tasks.length}) do lekcji
                                            </Button>
                                        )}

                                        {set.tasks.map((t) => (
                                            <div key={t.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs space-y-1.5">
                                                <p className="font-bold text-white">{t.title}</p>
                                                <p className="text-[11px] text-slate-300 whitespace-pre-line">{t.content}</p>
                                                {isTutor && (
                                                    <div className="flex gap-1.5 pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => addTasksFromSet([t])}
                                                            className="px-2 py-1 rounded-md bg-blue-600/30 hover:bg-blue-600 text-[10px] font-bold text-blue-200 hover:text-white"
                                                        >
                                                            + Do lekcji
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                addTasksFromSet([t]);
                                                                onSendTaskToBoard(t);
                                                            }}
                                                            className="px-2 py-1 rounded-md bg-violet-600/30 hover:bg-violet-600 text-[10px] font-bold text-violet-200 hover:text-white"
                                                        >
                                                            Wrzuć na tablicę
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
