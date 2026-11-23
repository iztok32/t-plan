import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Badge } from '@/Components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';
import { useTranslation } from '@/lib/i18n';
import type { ExpiryItem } from '@/types';

interface Props {
    /** null, kadar uporabnik nima dostopa do zaposlenih. */
    expiries: ExpiryItem[] | null;
    expiryWarningDays: number;
}

const KIND_LABELS: Record<ExpiryItem['kind'], string> = {
    contract: 'Contract',
    qualification: 'Certificate',
    document: 'Document',
    permit: 'Permit',
};

export default function Dashboard({ expiries, expiryWarningDays }: Props) {
    const { t } = useTranslation();

    return (
        <AuthenticatedLayout
            header={<h2 className="text-xl font-semibold leading-tight">{t('Dashboard')}</h2>}
        >
            <Head title={t('Dashboard')} />

            <div className="flex flex-1 flex-col gap-4">
                {expiries === null && (
                    <Card>
                        <CardContent className="py-6">{t("You're logged in!")}</CardContent>
                    </Card>
                )}
                {expiries !== null && (
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('Expiring validity')}</CardTitle>
                            <CardDescription>
                                {t('Expired items and items expiring in the next :days days.', { days: String(expiryWarningDays) })}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {expiries.length === 0 ? (
                                <p className="text-sm text-muted-foreground">{t('Nothing is expiring.')}</p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t('Employee')}</TableHead>
                                            <TableHead>{t('Type')}</TableHead>
                                            <TableHead>{t('Title')}</TableHead>
                                            <TableHead>{t('Valid until')}</TableHead>
                                            <TableHead>{t('Status')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {expiries.map((item, i) => (
                                            <TableRow key={`${item.employee_id}-${item.kind}-${i}`}>
                                                <TableCell>
                                                    <Link href={route('employee-list.show', item.employee_id)} className="font-medium hover:underline">
                                                        {item.employee_name}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="text-sm text-muted-foreground">{t(KIND_LABELS[item.kind])}</TableCell>
                                                <TableCell className="text-sm">{item.title}</TableCell>
                                                <TableCell className="text-sm">{format(new Date(item.date), 'dd.MM.yyyy')}</TableCell>
                                                <TableCell>
                                                    {item.status === 'expired' ? (
                                                        <Badge variant="destructive">{t('Expired')}</Badge>
                                                    ) : (
                                                        <Badge variant="outline">{t('Expires in :days days', { days: String(item.days_left) })}</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
