import { useEffect, useState } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { useTranslation } from '@/lib/i18n';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { DatePicker } from '@/Components/ui/date-picker';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/Components/ui/sheet';
import { AlertTriangle } from 'lucide-react';
import { PlanningAssignment, PlanningEmployee, PlanningEquipment, PlanningTask } from '../types';

interface Conflict {
    id: number;
    task_title: string;
    employee_name: string | null;
    equipment_name: string | null;
    planned_start: string;
    planned_end: string;
}

interface DefaultResource {
    employeeId?: number;
    equipmentId?: number;
    date?: string; // yyyy-MM-dd
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing?: PlanningAssignment;
    defaultResource?: DefaultResource;
    tasks: PlanningTask[];
    employees: PlanningEmployee[];
    equipment: PlanningEquipment[];
    canEdit: boolean;
    canDelete: boolean;
    onSaved: () => void;
}

interface FormState {
    task_id: string;
    employee_id: string;
    equipment_id: string;
    start_date: string;
    start_time: string;
    end_date: string;
    end_time: string;
    notes: string;
}

function emptyForm(defaults?: DefaultResource): FormState {
    const date = defaults?.date ?? format(new Date(), 'yyyy-MM-dd');
    return {
        task_id: '',
        employee_id: defaults?.employeeId ? String(defaults.employeeId) : '',
        equipment_id: defaults?.equipmentId ? String(defaults.equipmentId) : '',
        start_date: date,
        start_time: '08:00',
        end_date: date,
        end_time: '16:00',
        notes: '',
    };
}

function fromAssignment(assignment: PlanningAssignment): FormState {
    const start = new Date(assignment.planned_start);
    const end = new Date(assignment.planned_end);
    return {
        task_id: String(assignment.task_id),
        employee_id: assignment.employee_id ? String(assignment.employee_id) : '',
        equipment_id: assignment.equipment_id ? String(assignment.equipment_id) : '',
        start_date: format(start, 'yyyy-MM-dd'),
        start_time: format(start, 'HH:mm'),
        end_date: format(end, 'yyyy-MM-dd'),
        end_time: format(end, 'HH:mm'),
        notes: assignment.notes ?? '',
    };
}

export default function AssignmentModal({
    open, onOpenChange, editing, defaultResource, tasks, employees, equipment, canEdit, canDelete, onSaved,
}: Props) {
    const { t } = useTranslation();
    const [data, setData] = useState<FormState>(() => editing ? fromAssignment(editing) : emptyForm(defaultResource));
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setData(editing ? fromAssignment(editing) : emptyForm(defaultResource));
            setErrors({});
            setConflicts(null);
        }
    }, [open, editing, defaultResource]);

    const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setData(prev => ({ ...prev, [key]: value }));
        setConflicts(null);
    };

    const buildPayload = (confirmOverlap: boolean) => ({
        task_id: data.task_id ? Number(data.task_id) : null,
        employee_id: data.employee_id ? Number(data.employee_id) : null,
        equipment_id: data.equipment_id ? Number(data.equipment_id) : null,
        planned_start: `${data.start_date}T${data.start_time}:00`,
        planned_end: `${data.end_date}T${data.end_time}:00`,
        notes: data.notes || null,
        confirm_overlap: confirmOverlap,
    });

    const submit = async (confirmOverlap: boolean) => {
        setSaving(true);
        setErrors({});

        try {
            const payload = buildPayload(confirmOverlap);

            if (editing) {
                await axios.put(route('planning.assignments.update', editing.id), payload);
            } else {
                await axios.post(route('planning.assignments.store'), payload);
            }

            setConflicts(null);
            onSaved();
        } catch (e: any) {
            if (e.response?.status === 409) {
                setConflicts(e.response.data.conflicts ?? []);
            } else if (e.response?.status === 422) {
                const fieldErrors: Record<string, string> = {};
                Object.entries(e.response.data.errors ?? {}).forEach(([key, msgs]) => {
                    fieldErrors[key] = Array.isArray(msgs) ? (msgs[0] as string) : String(msgs);
                });
                setErrors(fieldErrors);
            } else {
                console.error(e);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!editing || !confirm(t('Ali ste prepričani, da želite izbrisati to zadolžitev?'))) return;

        setSaving(true);
        try {
            await axios.delete(route('planning.assignments.destroy', editing.id));
            onSaved();
        } catch (e) {
            console.error(e);
        } finally {
            setSaving(false);
        }
    };

    const formatConflictRange = (c: Conflict) =>
        `${new Date(c.planned_start).toLocaleString('sl-SI', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} – ${new Date(c.planned_end).toLocaleString('sl-SI', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <SheetTitle>{editing ? t('Uredi zadolžitev') : t('Nova zadolžitev')}</SheetTitle>
                    <SheetDescription>
                        {t('Dodelite nalogo zaposlenemu in/ali opremi za določeno obdobje.')}
                    </SheetDescription>
                </SheetHeader>

                <div className="space-y-4 mt-6">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pa_task">{t('Naloga')} *</Label>
                        <Select value={data.task_id} onValueChange={v => update('task_id', v)} disabled={!canEdit}>
                            <SelectTrigger id="pa_task"><SelectValue placeholder={t('Select...')} /></SelectTrigger>
                            <SelectContent>
                                {tasks.map(task => (
                                    <SelectItem key={task.id} value={String(task.id)}>{task.title}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.task_id && <p className="text-xs text-destructive">{errors.task_id}</p>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pa_employee">{t('Zaposlen')}</Label>
                        <Select value={data.employee_id || '__none'} onValueChange={v => update('employee_id', v === '__none' ? '' : v)} disabled={!canEdit}>
                            <SelectTrigger id="pa_employee"><SelectValue placeholder={t('None')} /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__none">{t('None')}</SelectItem>
                                {employees.map(emp => (
                                    <SelectItem key={emp.id} value={String(emp.id)}>{emp.full_name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.employee_id && <p className="text-xs text-destructive">{errors.employee_id}</p>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pa_equipment">{t('Oprema')}</Label>
                        <Select value={data.equipment_id || '__none'} onValueChange={v => update('equipment_id', v === '__none' ? '' : v)} disabled={!canEdit}>
                            <SelectTrigger id="pa_equipment"><SelectValue placeholder={t('None')} /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__none">{t('None')}</SelectItem>
                                {equipment.map(eq => (
                                    <SelectItem key={eq.id} value={String(eq.id)}>{eq.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.equipment_id && <p className="text-xs text-destructive">{errors.equipment_id}</p>}
                        <p className="text-xs text-muted-foreground">{t('Izberite vsaj eno: zaposlenega ali opremo (lahko tudi oboje).')}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>{t('Začetek')} *</Label>
                            <DatePicker value={data.start_date} onChange={v => update('start_date', v)} disabled={!canEdit} />
                            <Input type="time" value={data.start_time} onChange={e => update('start_time', e.target.value)} disabled={!canEdit} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>{t('Konec')} *</Label>
                            <DatePicker value={data.end_date} onChange={v => update('end_date', v)} disabled={!canEdit} />
                            <Input type="time" value={data.end_time} onChange={e => update('end_time', e.target.value)} disabled={!canEdit} />
                        </div>
                    </div>
                    {(errors.planned_start || errors.planned_end) && (
                        <p className="text-xs text-destructive">{errors.planned_start || errors.planned_end}</p>
                    )}

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pa_notes">{t('Opombe')}</Label>
                        <Textarea id="pa_notes" rows={3} value={data.notes} onChange={e => update('notes', e.target.value)} disabled={!canEdit} />
                    </div>

                    {conflicts && conflicts.length > 0 && (
                        <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 space-y-2">
                            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-medium text-sm">
                                <AlertTriangle className="h-4 w-4" />
                                {t('Zaznano prekrivanje z drugimi zadolžitvami')}
                            </div>
                            <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
                                {conflicts.map(c => (
                                    <li key={c.id}>
                                        {c.task_title} — {[c.employee_name, c.equipment_name].filter(Boolean).join(', ')} ({formatConflictRange(c)})
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {canEdit && (
                        <div className="flex justify-between gap-3 pt-2">
                            {editing && canDelete ? (
                                <Button type="button" variant="destructive" onClick={handleDelete} disabled={saving}>
                                    {t('Delete')}
                                </Button>
                            ) : <span />}
                            <div className="flex gap-3">
                                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
                                    {t('Cancel')}
                                </Button>
                                <Button type="button" onClick={() => submit(!!conflicts?.length)} disabled={saving}>
                                    {conflicts?.length ? t('Shrani kljub prekrivanju') : t('Save')}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
