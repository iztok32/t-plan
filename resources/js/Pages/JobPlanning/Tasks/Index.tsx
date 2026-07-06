import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/Components/ui/sheet';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    Plus,
    Search,
    Edit2,
    Trash2,
    ChevronRight,
    ChevronDown,
    GitBranch,
    Circle,
    CalendarClock,
    User,
} from 'lucide-react';
import { PageProps, Task, TaskPriority, TaskStatus } from '@/types';
import TaskForm, { STATUS_OPTIONS, PRIORITY_OPTIONS } from './Partials/TaskForm';

interface UserRef { id: number; name: string; }
interface TaskRef { id: number; title: string; parent_id: number | null; }
interface ProjectRef { id: number; name: string; is_system: boolean; }

interface Props {
    tasks: Task[];
    users: UserRef[];
    allTasks: TaskRef[];
    projects: ProjectRef[];
    defaultProjectId: number | null;
}

// ── Badge helpers ─────────────────────────────────────────────────────────────

const STATUS_VARIANT: Record<TaskStatus, string> = {
    draft:       'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    open:        'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    on_hold:     'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    completed:   'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    cancelled:   'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
};

const PRIORITY_VARIANT: Record<TaskPriority, string> = {
    low:    'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    normal: 'bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
    high:   'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300',
    urgent: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
};

function StatusBadge({ status, label }: { status: TaskStatus; label: string }) {
    return (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_VARIANT[status]}`}>
            {label}
        </span>
    );
}

function PriorityBadge({ priority, label }: { priority: TaskPriority; label: string }) {
    return (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_VARIANT[priority]}`}>
            {label}
        </span>
    );
}

// ── TaskRow (recursive) ────────────────────────────────────────────────────────

interface TaskRowProps {
    task: Task;
    depth: number;
    canEdit: boolean;
    canDelete: boolean;
    canCreate: boolean;
    onEdit: (task: Task) => void;
    onDelete: (id: number) => void;
    onAddChild: (parentId: number) => void;
    statusLabel: (s: TaskStatus) => string;
    priorityLabel: (p: TaskPriority) => string;
}

function TaskRow({ task, depth, canEdit, canDelete, canCreate, onEdit, onDelete, onAddChild, statusLabel, priorityLabel }: TaskRowProps) {
    const [expanded, setExpanded] = useState(true);
    const hasChildren = (task.children?.length ?? 0) > 0;
    const indent = depth * 24;

    return (
        <>
            <tr className={`border-b transition-colors hover:bg-muted/40 ${!task.is_active ? 'opacity-50' : ''}`}>
                {/* Naziv */}
                <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1" style={{ paddingLeft: `${indent}px` }}>
                        {hasChildren ? (
                            <button
                                type="button"
                                onClick={() => setExpanded(e => !e)}
                                className="shrink-0 p-0.5 rounded hover:bg-muted text-muted-foreground"
                            >
                                {expanded
                                    ? <ChevronDown className="h-3.5 w-3.5" />
                                    : <ChevronRight className="h-3.5 w-3.5" />}
                            </button>
                        ) : (
                            <span className="w-5 shrink-0" />
                        )}
                        <Circle className={`h-2 w-2 shrink-0 ${task.status === 'completed' ? 'text-green-500 fill-green-500' : 'text-muted-foreground'}`} />
                        <span className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                            {task.title}
                        </span>
                        {hasChildren && (
                            <span className="ml-1 text-xs text-muted-foreground">({task.children!.length})</span>
                        )}
                    </div>
                </td>

                {/* Projekt — prikazan samo pri korenskih nalogah */}
                <td className="py-2.5 pr-3 whitespace-nowrap">
                    {depth === 0 && task.project_name ? (
                        <span className="text-xs text-muted-foreground">{task.project_name}</span>
                    ) : (
                        <span />
                    )}
                </td>

                {/* Status */}
                <td className="py-2.5 pr-3 whitespace-nowrap">
                    <StatusBadge status={task.status} label={statusLabel(task.status)} />
                </td>

                {/* Prioriteta */}
                <td className="py-2.5 pr-3 whitespace-nowrap">
                    <PriorityBadge priority={task.priority} label={priorityLabel(task.priority)} />
                </td>

                {/* Odgovorna oseba */}
                <td className="py-2.5 pr-3">
                    {task.assignee_name ? (
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                            <User className="h-3 w-3 shrink-0" />
                            {task.assignee_name}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    )}
                </td>

                {/* Rok */}
                <td className="py-2.5 pr-3 whitespace-nowrap">
                    {task.due_date ? (
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                            <CalendarClock className="h-3 w-3 shrink-0" />
                            {new Date(task.due_date).toLocaleDateString('sl-SI')}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    )}
                </td>

                {/* Akcije */}
                <td className="py-2.5 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-1">
                        {canCreate && (
                            <Button variant="ghost" size="icon" className="h-7 w-7"
                                onClick={() => onAddChild(task.id)}
                                title="Dodaj podnaloge">
                                <GitBranch className="h-3.5 w-3.5" />
                            </Button>
                        )}
                        {canEdit && (
                            <Button variant="ghost" size="icon" className="h-7 w-7"
                                onClick={() => onEdit(task)}>
                                <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                                onClick={() => onDelete(task.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        )}
                    </div>
                </td>
            </tr>

            {/* Podnaloge (rekurzivno) */}
            {hasChildren && expanded && task.children!.map(child => (
                <TaskRow key={child.id} task={child} depth={depth + 1}
                    canEdit={canEdit} canDelete={canDelete} canCreate={canCreate}
                    onEdit={onEdit} onDelete={onDelete} onAddChild={onAddChild}
                    statusLabel={statusLabel} priorityLabel={priorityLabel}
                />
            ))}
        </>
    );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function Index({ tasks, users, allTasks, projects, defaultProjectId }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes('job-planning-tasks.create');
    const canEdit   = perms.includes('job-planning-tasks.edit');
    const canDelete = perms.includes('job-planning-tasks.delete');

    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [editingTask, setEditingTask]  = useState<Task | undefined>();
    const [newParentId, setNewParentId]  = useState<number | null>(null);
    const [deleteId, setDeleteId]        = useState<number | null>(null);
    const [search, setSearch]            = useState('');

    const statusLabel = (s: TaskStatus) =>
        t(STATUS_OPTIONS.find(o => o.value === s)?.label ?? s);
    const priorityLabel = (p: TaskPriority) =>
        t(PRIORITY_OPTIONS.find(o => o.value === p)?.label ?? p);

    const openCreate = (parentId: number | null = null) => {
        setEditingTask(undefined);
        setNewParentId(parentId);
        setIsSheetOpen(true);
    };

    const openEdit = (task: Task) => {
        setEditingTask(task);
        setNewParentId(null);
        setIsSheetOpen(true);
    };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route('job-planning-tasks.destroy', deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    // Flat search — poišče po naslovu v celotnem drevesu
    const filterTasks = (list: Task[]): Task[] => {
        if (!search) return list;
        const q = search.toLowerCase();
        return list.reduce<Task[]>((acc, t) => {
            const filteredChildren = filterTasks(t.children ?? []);
            if (t.title.toLowerCase().includes(q) || filteredChildren.length > 0) {
                acc.push({ ...t, children: filteredChildren });
            }
            return acc;
        }, []);
    };

    const visibleTasks = filterTasks(tasks);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Tasks')}
                </h2>
            }
        >
            <Head title={t('Tasks')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Tasks')}</CardTitle>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('Search tasks...')}
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="pl-8 w-56"
                                />
                            </div>
                            {canCreate && (
                                <Button onClick={() => openCreate(null)} size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    {t('Add Task')}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground">
                                        <th className="px-4 py-2.5 text-left font-medium">{t('Title')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Project')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Status')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Priority')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Assigned To')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Due Date')}</th>
                                        <th className="px-4 py-2.5 text-right font-medium">{t('Actions')}</th>
                                    </tr>
                                </thead>
                                <tbody className="px-4">
                                    {visibleTasks.length > 0 ? (
                                        visibleTasks.map(task => (
                                            <TaskRow
                                                key={task.id}
                                                task={task}
                                                depth={0}
                                                canEdit={canEdit}
                                                canDelete={canDelete}
                                                canCreate={canCreate}
                                                onEdit={openEdit}
                                                onDelete={setDeleteId}
                                                onAddChild={openCreate}
                                                statusLabel={statusLabel}
                                                priorityLabel={priorityLabel}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center text-muted-foreground text-sm">
                                                {search ? t('No tasks match your search.') : t('No tasks yet.')}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Add / Edit sheet */}
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>
                            {editingTask ? t('Edit Task') : newParentId ? t('Add Subtask') : t('Add Task')}
                        </SheetTitle>
                        <SheetDescription>
                            {editingTask ? t('Update task information.') : t('Create a new task.')}
                        </SheetDescription>
                    </SheetHeader>
                    <TaskForm
                        task={editingTask}
                        parentId={newParentId}
                        users={users}
                        allTasks={allTasks}
                        projects={projects}
                        defaultProjectId={defaultProjectId}
                        onClose={() => setIsSheetOpen(false)}
                    />
                </SheetContent>
            </Sheet>

            {/* Delete dialog */}
            <Dialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                        <DialogDescription>
                            {t('The task will be soft-deleted. Subtasks will remain but become orphaned.')}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setDeleteId(null)}>{t('Cancel')}</Button>
                        <Button variant="destructive" onClick={confirmDelete}>{t('Delete')}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
