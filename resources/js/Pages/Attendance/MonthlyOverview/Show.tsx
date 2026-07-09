import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/Components/ui/tabs';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isToday as isTodayFn,
    format,
} from 'date-fns';

interface IntervalEntry {
    id: number;
    type_name: string;
    is_primary: boolean;
    check_in: string;
    check_out: string | null;
}

interface DayEntry {
    date: string;
    day_of_week: number; // 1 = Monday ... 7 = Sunday
    is_weekend: boolean;
    total_hours: number;
    intervals: IntervalEntry[];
    is_holiday: boolean;
    holiday_name: string | null;
}

interface Props {
    employee: { id: number; full_name: string };
    days: DayEntry[];
    summary: {
        days_worked: number;
        total_hours: number;
        average_hours_per_day: number;
    };
    filters: { year: number; month: number };
}

const MONTH_NAMES = [
    'Januar', 'Februar', 'Marec', 'April', 'Maj', 'Junij',
    'Julij', 'Avgust', 'September', 'Oktober', 'November', 'December',
];

const WEEKDAY_SHORT = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'];
const WEEKDAY_FULL = ['Ponedeljek', 'Torek', 'Sreda', 'Četrtek', 'Petek', 'Sobota', 'Nedelja'];

function formatTime(value: string | null): string {
    if (!value) return '—';
    return new Date(value).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(value: string): string {
    const [, month, day] = value.split('-');
    return `${day}.${month}.`;
}

function primaryRange(day: DayEntry): string | null {
    const primaries = day.intervals.filter(i => i.is_primary);
    if (primaries.length === 0) return null;

    const start = new Date(Math.min(...primaries.map(i => new Date(i.check_in).getTime())));
    const end = new Date(Math.max(...primaries.map(i => (i.check_out ? new Date(i.check_out).getTime() : Date.now()))));

    return `${start.toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })}–${end.toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })}`;
}

export default function Show({ employee, days, summary, filters }: Props) {
    const { t } = useTranslation();

    const monthDate = new Date(filters.year, filters.month - 1, 1);
    const gridStart = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
    const gridDays = eachDayOfInterval({ start: gridStart, end: gridEnd });

    const daysByDate = new Map(days.map(d => [d.date, d]));

    const weeks: Date[][] = [];
    for (let i = 0; i < gridDays.length; i += 7) {
        weeks.push(gridDays.slice(i, i + 7));
    }

    const navigateMonth = (delta: number) => {
        let month = filters.month + delta;
        let year = filters.year;
        if (month < 1) { month = 12; year -= 1; }
        if (month > 12) { month = 1; year += 1; }
        router.get(route('attendance-monthly-overview.show', employee.id), { month, year }, { preserveScroll: true });
    };

    const goToToday = () => {
        const now = new Date();
        router.get(route('attendance-monthly-overview.show', employee.id), {
            month: now.getMonth() + 1,
            year: now.getFullYear(),
        }, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {employee.full_name} — {MONTH_NAMES[filters.month - 1]} {filters.year}
                </h2>
            }
        >
            <Head title={`${employee.full_name} — ${MONTH_NAMES[filters.month - 1]} ${filters.year}`} />

            <div className="space-y-4">
                <div>
                    <Link href={route('attendance-monthly-overview.index', { month: filters.month, year: filters.year })}>
                        <Button variant="ghost" size="sm" className="gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            {t('Nazaj na seznam')}
                        </Button>
                    </Link>
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-3 pb-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" onClick={() => navigateMonth(-1)}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon" onClick={() => navigateMonth(1)}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={goToToday}>
                                    {t('Danes')}
                                </Button>
                                <CardTitle className="ml-1 capitalize">
                                    {employee.full_name} — {MONTH_NAMES[filters.month - 1]} {filters.year}
                                </CardTitle>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">{t('Dni dela')}: {summary.days_worked}</Badge>
                                <Badge variant="outline">{t('Skupaj ur')}: {summary.total_hours.toFixed(2)} h</Badge>
                                <Badge variant="outline">{t('Povprečno ur/dan')}: {summary.average_hours_per_day.toFixed(2)} h</Badge>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="calendar">
                            <TabsList>
                                <TabsTrigger value="calendar">{t('Koledarski pregled')}</TabsTrigger>
                                <TabsTrigger value="table">{t('Tabelarni pogled')}</TabsTrigger>
                            </TabsList>

                            <TabsContent value="calendar">
                                <div className="border border-border rounded-xl bg-background overflow-hidden">
                                    <div className="grid grid-cols-7 border-b border-border">
                                        {WEEKDAY_FULL.map(name => (
                                            <div key={name} className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                                {name}
                                            </div>
                                        ))}
                                    </div>

                                    <div
                                        className="grid"
                                        style={{ gridTemplateRows: `repeat(${weeks.length}, minmax(80px, 1fr))` }}
                                    >
                                        {weeks.map((week, wi) => (
                                            <div key={wi} className="grid grid-cols-7">
                                                {week.map(date => {
                                                    const dateKey = format(date, 'yyyy-MM-dd');
                                                    const day = daysByDate.get(dateKey);
                                                    const inMonth = isSameMonth(date, monthDate);
                                                    const range = day ? primaryRange(day) : null;

                                                    return (
                                                        <div
                                                            key={dateKey}
                                                            title={day?.holiday_name ?? undefined}
                                                            className={cn(
                                                                'border-b border-r border-border p-1 min-h-[80px] overflow-hidden',
                                                                !inMonth && 'bg-muted/30',
                                                                day?.is_holiday && 'bg-amber-500/10',
                                                            )}
                                                        >
                                                            <div className="flex items-center gap-1">
                                                                <span className={cn(
                                                                    'inline-flex items-center justify-center w-6 h-6 text-xs font-medium rounded-full',
                                                                    isTodayFn(date)
                                                                        ? 'bg-primary text-primary-foreground'
                                                                        : inMonth
                                                                        ? 'text-foreground'
                                                                        : 'text-muted-foreground',
                                                                )}>
                                                                    {format(date, 'd')}
                                                                </span>
                                                                {day?.is_holiday && (
                                                                    <span className="text-xs" aria-hidden="true">⭐</span>
                                                                )}
                                                            </div>
                                                            {day?.is_holiday && (
                                                                <div className="text-xs leading-snug text-amber-700 dark:text-amber-400 truncate px-0.5">
                                                                    {day.holiday_name}
                                                                </div>
                                                            )}
                                                            {range && (
                                                                <div className="w-full text-left text-xs leading-snug px-0.5 py-px rounded flex items-center gap-1">
                                                                    <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0 mt-px bg-sky-500" />
                                                                    <span className="truncate">{range} ({day!.total_hours.toFixed(2)}h)</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="shrink-0 border-t border-border px-4 py-2.5">
                                        <p className="text-xs font-semibold mb-1.5">{t('Legenda')}</p>
                                        <div className="flex flex-wrap gap-x-6 gap-y-1.5 items-center text-xs text-muted-foreground">
                                            <span className="flex items-center gap-1.5">
                                                <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0 bg-sky-500" />
                                                {t('Delovne ure')}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <span aria-hidden="true">⭐</span>
                                                {t('Praznik')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="table">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-28">{t('Datum')}</TableHead>
                                            <TableHead className="w-16">{t('Dan')}</TableHead>
                                            <TableHead className="w-32 text-center">{t('Skupaj ur')}</TableHead>
                                            <TableHead>{t('Intervali')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {days.map(day => (
                                            <TableRow key={day.date} className={cn(day.is_weekend && 'bg-muted/40', day.is_holiday && 'bg-amber-500/10')}>
                                                <TableCell className="font-medium">
                                                    {formatDate(day.date)}
                                                    {day.is_holiday && (
                                                        <span className="ml-1" title={day.holiday_name ?? undefined} aria-hidden="true">⭐</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">{WEEKDAY_SHORT[day.day_of_week - 1]}</TableCell>
                                                <TableCell className="text-center">
                                                    {day.total_hours > 0 ? `${day.total_hours.toFixed(2)} h` : <span className="text-muted-foreground">—</span>}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-0.5">
                                                        {day.is_holiday && (
                                                            <span className="text-sm text-amber-700 dark:text-amber-400">
                                                                ⭐ {day.holiday_name}
                                                            </span>
                                                        )}
                                                        {day.intervals.length > 0 ? (
                                                            day.intervals.map(interval => (
                                                                <span key={interval.id} className="text-sm">
                                                                    <span className={interval.is_primary ? 'font-medium' : 'text-muted-foreground'}>
                                                                        {interval.type_name}
                                                                    </span>
                                                                    {' '}{formatTime(interval.check_in)}–{formatTime(interval.check_out)}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            !day.is_holiday && <span className="text-muted-foreground">—</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
