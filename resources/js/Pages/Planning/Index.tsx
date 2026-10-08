import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { addDays, format, startOfWeek } from 'date-fns';
import { cn } from '@/lib/utils';
import { PageProps } from '@/types';
import { PlanningAssignment, PlanningEmployee, PlanningEquipment, PlanningTask, ResourceType } from './types';
import AssignmentModal from './Partials/AssignmentModal';

interface Props {
    assignments: PlanningAssignment[];
    employees: PlanningEmployee[];
    equipment: PlanningEquipment[];
    tasks: PlanningTask[];
    filters: { start: string; resource_type: ResourceType };
}

type DragMode = 'move' | 'resize-start' | 'resize-end';

interface DragState {
    assignment: PlanningAssignment;
    mode: DragMode;
    startX: number;
    dayWidth: number;
    deltaDays: number;
}

const WEEKDAY_SHORT = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'];
const TASK_COLORS = ['#0ea5e9', '#8b5cf6', '#f43f5e', '#14b8a6', '#f59e0b', '#fb923c'];

function colorForTask(taskId: number): string {
    return TASK_COLORS[taskId % TASK_COLORS.length];
}

function dayIndex(weekStart: Date, date: Date): number {
    const start = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((target.getTime() - start.getTime()) / 86400000);
}

function effectiveRange(assignment: PlanningAssignment, drag: DragState | null): { start: Date; end: Date } {
    const start = new Date(assignment.planned_start);
    const end = new Date(assignment.planned_end);

    if (!drag || drag.assignment.id !== assignment.id || drag.deltaDays === 0) {
        return { start, end };
    }

    if (drag.mode === 'move') {
        return { start: addDays(start, drag.deltaDays), end: addDays(end, drag.deltaDays) };
    }

    if (drag.mode === 'resize-start') {
        const newStart = addDays(start, drag.deltaDays);
        return { start: newStart < end ? newStart : start, end };
    }

    const newEnd = addDays(end, drag.deltaDays);
    return { start, end: newEnd > start ? newEnd : end };
}

interface LaidOutAssignment {
    assignment: PlanningAssignment;
    dayStart: number;
    dayEnd: number;
}

function layoutLanes(list: PlanningAssignment[], weekStart: Date, drag: DragState | null): LaidOutAssignment[][] {
    const items: LaidOutAssignment[] = list
        .map(assignment => {
            const { start, end } = effectiveRange(assignment, drag);
            return {
                assignment,
                dayStart: Math.min(6, Math.max(0, dayIndex(weekStart, start))),
                dayEnd: Math.min(6, Math.max(0, dayIndex(weekStart, end))),
            };
        })
        .sort((a, b) => a.dayStart - b.dayStart);

    const lanes: LaidOutAssignment[][] = [];
    for (const item of items) {
        let placed = false;
        for (const lane of lanes) {
            if (lane[lane.length - 1].dayEnd < item.dayStart) {
                lane.push(item);
                placed = true;
                break;
            }
        }
        if (!placed) {
            lanes.push([item]);
        }
    }
    return lanes;
}

export default function Index({ assignments, employees, equipment, tasks, filters }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];
    const canCreate = perms.includes('planning.create');
    const canEdit = perms.includes('planning.edit');
    const canDelete = perms.includes('planning.delete');

    const weekStart = useMemo(() => startOfWeek(new Date(filters.start), { weekStartsOn: 1 }), [filters.start]);
    const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<PlanningAssignment | undefined>();
    const [defaultResource, setDefaultResource] = useState<{ employeeId?: number; equipmentId?: number; date?: string } | undefined>();
    const [drag, setDrag] = useState<DragState | null>(null);
    const dragRef = useRef<DragState | null>(null);

    useEffect(() => { dragRef.current = drag; }, [drag]);

    const navigateWeek = (delta: number) => {
        router.get(route('planning.index'), {
            start: format(addDays(weekStart, delta * 7), 'yyyy-MM-dd'),
            resource_type: filters.resource_type,
        }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const goToToday = () => {
        router.get(route('planning.index'), {
            start: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
            resource_type: filters.resource_type,
        }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const setResourceType = (rt: ResourceType) => {
        router.get(route('planning.index'), { start: filters.start, resource_type: rt }, { preserveScroll: true });
    };

    const reload = () => {
        setModalOpen(false);
        router.reload({ only: ['assignments'] });
    };

    const openCreate = (resource?: { employeeId?: number; equipmentId?: number }, date?: Date) => {
        if (!canCreate) return;
        setEditing(undefined);
        setDefaultResource({ ...resource, date: date ? format(date, 'yyyy-MM-dd') : undefined });
        setModalOpen(true);
    };

    const openEdit = (assignment: PlanningAssignment) => {
        setEditing(assignment);
        setDefaultResource(undefined);
        setModalOpen(true);
    };

    const commitDrag = async (finished: DragState, confirmOverlap = false) => {
        if (finished.deltaDays === 0) {
            openEdit(finished.assignment);
            return;
        }

        const { start: originStart, end: originEnd } = effectiveRange(finished.assignment, null);
        const { start: newStart, end: newEnd } = effectiveRange(finished.assignment, finished);

        if (newStart.getTime() === originStart.getTime() && newEnd.getTime() === originEnd.getTime()) {
            return;
        }

        try {
            await axios.put(route('planning.assignments.update', finished.assignment.id), {
                task_id: finished.assignment.task_id,
                employee_id: finished.assignment.employee_id,
                equipment_id: finished.assignment.equipment_id,
                planned_start: format(newStart, "yyyy-MM-dd'T'HH:mm:ss"),
                planned_end: format(newEnd, "yyyy-MM-dd'T'HH:mm:ss"),
                notes: finished.assignment.notes,
                confirm_overlap: confirmOverlap,
            });
            router.reload({ only: ['assignments'] });
        } catch (e: any) {
            if (e.response?.status === 409) {
                const conflicts = e.response.data.conflicts ?? [];
                const summary = conflicts
                    .map((c: any) => `${c.task_title} (${[c.employee_name, c.equipment_name].filter(Boolean).join(', ')})`)
                    .join('\n');
                if (window.confirm(`${t('Zaznano prekrivanje z:')}\n${summary}\n\n${t('Želite kljub temu shraniti?')}`)) {
                    await commitDrag(finished, true);
                }
            } else {
                console.error(e);
            }
        }
    };

    useEffect(() => {
        if (!drag) return;

        const handleMouseMove = (e: MouseEvent) => {
            setDrag(prev => {
                if (!prev) return prev;
                const rawDelta = Math.round((e.clientX - prev.startX) / prev.dayWidth);
                return { ...prev, deltaDays: rawDelta };
            });
        };

        const handleMouseUp = () => {
            const finished = dragRef.current;
            setDrag(null);
            if (finished) {
                commitDrag(finished);
            }
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp, { once: true });
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [drag?.assignment.id, drag?.mode]);

    const startDrag = (e: React.MouseEvent, assignment: PlanningAssignment, mode: DragMode) => {
        if (!canEdit) return;
        e.stopPropagation();
        e.preventDefault();
        const rowTrack = (e.currentTarget as HTMLElement).closest('.row-track');
        if (!rowTrack) return;
        const rect = rowTrack.getBoundingClientRect();
        setDrag({ assignment, mode, startX: e.clientX, dayWidth: rect.width / 7, deltaDays: 0 });
    };

    const employeeAssignments = useMemo(() => {
        const map = new Map<number, PlanningAssignment[]>();
        for (const a of assignments) {
            if (!a.employee_id) continue;
            const list = map.get(a.employee_id) ?? [];
            list.push(a);
            map.set(a.employee_id, list);
        }
        return map;
    }, [assignments]);

    const equipmentAssignments = useMemo(() => {
        const map = new Map<number, PlanningAssignment[]>();
        for (const a of assignments) {
            if (!a.equipment_id) continue;
            const list = map.get(a.equipment_id) ?? [];
            list.push(a);
            map.set(a.equipment_id, list);
        }
        return map;
    }, [assignments]);

    const renderSection = (
        title: string,
        rows: { id: number; label: string }[],
        assignmentsByResource: Map<number, PlanningAssignment[]>,
        resourceKey: 'employeeId' | 'equipmentId',
    ) => (
        <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid" style={{ gridTemplateColumns: '180px repeat(7, minmax(0,1fr))' }}>
                <div className="p-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-r border-border bg-muted/30">
                    {title}
                </div>
                {weekDays.map(d => (
                    <div key={d.toISOString()} className="p-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-border">
                        {WEEKDAY_SHORT[d.getDay() === 0 ? 6 : d.getDay() - 1]} {format(d, 'd.M.')}
                    </div>
                ))}
            </div>

            {rows.length === 0 && (
                <div className="p-6 text-center text-sm text-muted-foreground">{t('No entries found.')}</div>
            )}

            {rows.map(row => {
                const list = assignmentsByResource.get(row.id) ?? [];
                const lanes = layoutLanes(list, weekStart, drag);
                const laneCount = Math.max(1, lanes.length);

                return (
                    <div key={row.id} className="grid border-b border-border last:border-b-0" style={{ gridTemplateColumns: '180px repeat(7, minmax(0,1fr))' }}>
                        <div className="p-2 text-sm font-medium border-r border-border flex items-center truncate">
                            {row.label}
                        </div>
                        <div
                            className={cn('row-track col-span-7 relative select-none', canCreate && 'cursor-pointer')}
                            style={{ height: laneCount * 28 + 8 }}
                            onClick={e => {
                                if (!canCreate) return;
                                const rect = e.currentTarget.getBoundingClientRect();
                                const idx = Math.min(6, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 7)));
                                openCreate({ [resourceKey]: row.id }, addDays(weekStart, idx));
                            }}
                        >
                            <div className="absolute inset-0 grid grid-cols-7 pointer-events-none">
                                {weekDays.map((d, i) => (
                                    <div key={i} className="border-r border-border/50 last:border-r-0" />
                                ))}
                            </div>
                            {lanes.flatMap((lane, laneIdx) => lane.map(item => {
                                const isDragging = drag?.assignment.id === item.assignment.id;

                                return (
                                    <div
                                        key={item.assignment.id}
                                        onClick={e => e.stopPropagation()}
                                        onMouseDown={e => startDrag(e, item.assignment, 'move')}
                                        title={`${item.assignment.task_title} (${format(new Date(item.assignment.planned_start), 'HH:mm')}–${format(new Date(item.assignment.planned_end), 'HH:mm')})`}
                                        className={cn(
                                            'absolute text-xs text-left rounded truncate text-white shadow-xs group',
                                            canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                                            isDragging ? 'opacity-90 ring-2 ring-white z-10' : 'hover:opacity-90',
                                        )}
                                        style={{
                                            top: laneIdx * 28 + 4,
                                            left: `${(item.dayStart / 7) * 100}%`,
                                            width: `${((item.dayEnd - item.dayStart + 1) / 7) * 100}%`,
                                            height: 22,
                                            lineHeight: '22px',
                                            backgroundColor: colorForTask(item.assignment.task_id),
                                        }}
                                    >
                                        {canEdit && (
                                            <span
                                                onMouseDown={e => startDrag(e, item.assignment, 'resize-start')}
                                                className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/40 rounded-l"
                                            />
                                        )}
                                        <span className="px-1.5 pointer-events-none">{item.assignment.task_title}</span>
                                        {canEdit && (
                                            <span
                                                onMouseDown={e => startDrag(e, item.assignment, 'resize-end')}
                                                className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/40 rounded-r"
                                            />
                                        )}
                                    </div>
                                );
                            }))}
                        </div>
                    </div>
                );
            })}
        </div>
    );

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Razpored dela')}
                </h2>
            }
        >
            <Head title={t('Razpored dela')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-4">
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" onClick={() => navigateWeek(-1)}>
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="icon" onClick={() => navigateWeek(1)}>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={goToToday}>
                                {t('Danes')}
                            </Button>
                            <CardTitle className="ml-1">
                                {format(weekStart, 'd.M.')} – {format(addDays(weekStart, 6), 'd.M.yyyy')}
                            </CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 border border-border rounded-lg p-0.5 bg-muted">
                                {(['employee', 'equipment', 'all'] as ResourceType[]).map(rt => (
                                    <button
                                        key={rt}
                                        onClick={() => setResourceType(rt)}
                                        className={cn(
                                            'px-3 py-1.5 text-sm rounded-md transition-colors font-medium',
                                            filters.resource_type === rt ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {rt === 'employee' ? t('Zaposleni') : rt === 'equipment' ? t('Oprema') : t('Vsi')}
                                    </button>
                                ))}
                            </div>
                            {canCreate && (
                                <Button size="sm" className="gap-2" onClick={() => openCreate()}>
                                    <Plus className="h-4 w-4" />
                                    {t('Add')}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {filters.resource_type !== 'equipment' && renderSection(
                            t('Zaposleni'),
                            employees.map(e => ({ id: e.id, label: e.full_name })),
                            employeeAssignments,
                            'employeeId',
                        )}
                        {filters.resource_type !== 'employee' && renderSection(
                            t('Oprema'),
                            equipment.map(e => ({ id: e.id, label: e.name })),
                            equipmentAssignments,
                            'equipmentId',
                        )}
                    </CardContent>
                </Card>
            </div>

            <AssignmentModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                editing={editing}
                defaultResource={defaultResource}
                tasks={tasks}
                employees={employees}
                equipment={equipment}
                canEdit={editing ? canEdit : canCreate}
                canDelete={canDelete}
                onSaved={reload}
            />
        </AuthenticatedLayout>
    );
}
