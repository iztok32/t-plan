import { useForm } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { Textarea } from '@/Components/ui/textarea';
import { DatePicker } from '@/Components/ui/date-picker';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import { Task } from '@/types';

interface User { id: number; name: string; }
interface TaskRef { id: number; title: string; parent_id: number | null; }
interface ProjectRef { id: number; name: string; is_system: boolean; }

interface Props {
    task?: Task;
    parentId?: number | null;
    users: User[];
    allTasks: TaskRef[];
    projects: ProjectRef[];
    defaultProjectId: number | null;
    onClose: () => void;
}

export const STATUS_OPTIONS = [
    { value: 'draft',       label: 'Osnutek' },
    { value: 'open',        label: 'Odprta' },
    { value: 'in_progress', label: 'V teku' },
    { value: 'on_hold',     label: 'Zadržana' },
    { value: 'completed',   label: 'Zaključena' },
    { value: 'cancelled',   label: 'Preklicana' },
];

export const PRIORITY_OPTIONS = [
    { value: 'low',    label: 'Nizka' },
    { value: 'normal', label: 'Normalna' },
    { value: 'high',   label: 'Visoka' },
    { value: 'urgent', label: 'Nujna' },
];

const NONE = '__none__';

export default function TaskForm({ task, parentId, users, allTasks, projects, defaultProjectId, onClose }: Props) {
    const { t } = useTranslation();

    // A task is a root task when it has no parent (editing) or no parentId (creating)
    const isRootTask = !task?.parent_id && !parentId;

    const { data, setData, post, put, errors, processing, transform } = useForm({
        parent_id:   task?.parent_id?.toString() ?? parentId?.toString() ?? NONE,
        project_id:  task?.project_id?.toString() ?? defaultProjectId?.toString() ?? NONE,
        title:       task?.title ?? '',
        description: task?.description ?? '',
        status:      task?.status ?? 'open',
        priority:    task?.priority ?? 'normal',
        assigned_to: task?.assigned_to?.toString() ?? NONE,
        due_date:    task?.due_date ?? '',
        is_active:   task?.is_active ?? true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform(d => ({
            ...d,
            parent_id:   d.parent_id   === NONE ? '' : d.parent_id,
            project_id:  d.project_id  === NONE ? '' : d.project_id,
            assigned_to: d.assigned_to === NONE ? '' : d.assigned_to,
        }));
        if (task) {
            put(route('job-planning-tasks.update', task.id), { onSuccess: onClose });
        } else {
            post(route('job-planning-tasks.store'), { onSuccess: onClose });
        }
    };

    // Exclude self from parent selector
    const parentOptions = allTasks.filter(pt => pt.id !== task?.id);

    return (
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="title">{t('Title')} *</Label>
                <Input id="title" value={data.title}
                    onChange={e => setData('title', e.target.value)} required />
                {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="parent_id">{t('Parent Task')}</Label>
                <Select value={data.parent_id} onValueChange={v => setData('parent_id', v)}>
                    <SelectTrigger id="parent_id">
                        <SelectValue placeholder={t('None (root task)')} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>{t('None (root task)')}</SelectItem>
                        {parentOptions.map(pt => (
                            <SelectItem key={pt.id} value={pt.id.toString()}>
                                {pt.parent_id ? '↳ ' : ''}{pt.title}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {errors.parent_id && <p className="text-xs text-destructive">{errors.parent_id}</p>}
            </div>

            {/* Project — only editable on root tasks; subtasks inherit from parent */}
            {isRootTask ? (
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="project_id">{t('Project')}</Label>
                    <Select value={data.project_id} onValueChange={v => setData('project_id', v)}>
                        <SelectTrigger id="project_id"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {projects.map(p => (
                                <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.project_id && <p className="text-xs text-destructive">{errors.project_id}</p>}
                </div>
            ) : (
                <div className="flex flex-col gap-1.5">
                    <Label>{t('Project')}</Label>
                    <p className="text-sm text-muted-foreground">
                        {task?.project_name ?? projects.find(p => p.id.toString() === data.project_id)?.name ?? '—'}
                        <span className="ml-2 text-xs">({t('inherited from parent')})</span>
                    </p>
                </div>
            )}

            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="status">{t('Status')}</Label>
                    <Select value={data.status} onValueChange={v => setData('status', v)}>
                        <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {STATUS_OPTIONS.map(o => (
                                <SelectItem key={o.value} value={o.value}>{t(o.label)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="priority">{t('Priority')}</Label>
                    <Select value={data.priority} onValueChange={v => setData('priority', v)}>
                        <SelectTrigger id="priority"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {PRIORITY_OPTIONS.map(o => (
                                <SelectItem key={o.value} value={o.value}>{t(o.label)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.priority && <p className="text-xs text-destructive">{errors.priority}</p>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="assigned_to">{t('Assigned To')}</Label>
                    <Select value={data.assigned_to} onValueChange={v => setData('assigned_to', v)}>
                        <SelectTrigger id="assigned_to">
                            <SelectValue placeholder={t('Unassigned')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>{t('Unassigned')}</SelectItem>
                            {users.map(u => (
                                <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.assigned_to && <p className="text-xs text-destructive">{errors.assigned_to}</p>}
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>{t('Due Date')}</Label>
                    <div className="w-fit">
                        <DatePicker
                            value={data.due_date}
                            onChange={v => setData('due_date', v)}
                            fromYear={2020}
                            toYear={2035}
                        />
                    </div>
                    {errors.due_date && <p className="text-xs text-destructive">{errors.due_date}</p>}
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="description">{t('Description')}</Label>
                <Textarea id="description" value={data.description} rows={4}
                    onChange={e => setData('description', e.target.value)} />
                {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
            </div>

            <div className="flex items-center gap-2">
                <Checkbox id="is_active" checked={data.is_active}
                    onCheckedChange={v => setData('is_active', !!v)} />
                <Label htmlFor="is_active" className="cursor-pointer">{t('Active')}</Label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
                <Button type="submit" disabled={processing}>
                    {task ? t('Update') : t('Create')}
                </Button>
            </div>
        </form>
    );
}
