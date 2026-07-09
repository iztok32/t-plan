import { useEffect, useState } from 'react';
import axios from 'axios';
import { usePage } from '@inertiajs/react';
import { Clock } from 'lucide-react';
import { Button } from '@/Components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogTrigger,
} from '@/Components/ui/dialog';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';

interface OpenInterval {
    id: number;
    type_id: number;
    type_name: string;
    since: string;
}

interface TypeOption {
    id: number;
    name: string;
}

interface StatusResponse {
    is_employee: boolean;
    clocked_in: boolean;
    primary: OpenInterval | null;
    dependent: OpenInterval | null;
    available_types: TypeOption[];
}

export default function AttendanceClock() {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const isEmployee = !!auth.user?.employee_id;

    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<StatusResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchStatus = async () => {
        try {
            const { data } = await axios.get<StatusResponse>(route('attendance.status'));
            setStatus(data);
        } catch (e) {
            console.error('Failed to load attendance status:', e);
        }
    };

    useEffect(() => {
        if (isEmployee) {
            fetchStatus();
        }
    }, [isEmployee]);

    if (!isEmployee) {
        return null;
    }

    const handleOpenChange = (value: boolean) => {
        setOpen(value);
        setError(null);
        if (value) {
            fetchStatus();
        }
    };

    const handleClockIn = async (typeId: number) => {
        setLoading(true);
        setError(null);
        try {
            await axios.post(route('attendance.clock-in'), {
                attendance_interval_type_id: typeId,
            });
            await fetchStatus();
        } catch (e: any) {
            setError(e.response?.data?.message ?? t('Napaka pri prijavi na delo.'));
        } finally {
            setLoading(false);
        }
    };

    const handleClockOut = async () => {
        setLoading(true);
        setError(null);
        try {
            await axios.post(route('attendance.clock-out'));
            await fetchStatus();
        } catch (e: any) {
            setError(e.response?.data?.message ?? t('Napaka pri odjavi z dela.'));
        } finally {
            setLoading(false);
        }
    };

    const current = status?.dependent ?? status?.primary ?? null;
    const dotColor = status?.dependent ? 'bg-amber-500' : status?.primary ? 'bg-green-500' : 'bg-gray-400';

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="relative inline-flex items-center justify-center rounded-md p-1.5 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    aria-label={t('Evidenca delovnega časa')}
                >
                    <Clock className="h-5 w-5" />
                    <span className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ${dotColor}`} />
                </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{t('Evidenca delovnega časa')}</DialogTitle>
                    <DialogDescription>
                        {current
                            ? `${t('Prijavljeni ste na')}: ${current.type_name} (${t('od')} ${new Date(current.since).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })})`
                            : t('Trenutno niste prijavljeni na delo.')}
                    </DialogDescription>
                </DialogHeader>

                {status?.primary && (
                    <p className="text-xs text-muted-foreground -mt-2">
                        {t('Glavni interval')}: {status.primary.type_name} ({t('od')} {new Date(status.primary.since).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })})
                    </p>
                )}

                {error && (
                    <p className="text-sm text-destructive">{error}</p>
                )}

                {status?.available_types && status.available_types.length > 0 && !status.dependent && (
                    <div className="flex flex-col gap-2">
                        {status.available_types.map(tp => (
                            <Button key={tp.id} variant="outline" onClick={() => handleClockIn(tp.id)} disabled={loading}>
                                {t('Prijava')}: {tp.name}
                            </Button>
                        ))}
                    </div>
                )}

                {current && (
                    <DialogFooter>
                        <Button variant="destructive" onClick={handleClockOut} disabled={loading}>
                            {t('Odjava')}: {current.type_name}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
