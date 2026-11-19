import { differenceInCalendarDays } from 'date-fns';
import { Badge } from '@/Components/ui/badge';
import { useTranslation } from '@/lib/i18n';

export type ExpiryStatus = 'future' | 'valid' | 'indefinite' | 'expiring' | 'expired';

export function getExpiryStatus(validTo: string | null, warningDays: number, validFrom?: string | null): ExpiryStatus {
    const today = new Date();
    if (validFrom && differenceInCalendarDays(new Date(validFrom), today) > 0) return 'future';
    if (!validTo) return 'indefinite';
    const daysLeft = differenceInCalendarDays(new Date(validTo), today);
    if (daysLeft < 0) return 'expired';
    if (daysLeft <= warningDays) return 'expiring';
    return 'valid';
}

/** Oznaka veljavnosti za pogodbe, kvalifikacije in dokumente. */
export function ExpiryBadge({ validTo, validFrom, warningDays, openEndedLabel }: {
    validTo: string | null;
    validFrom?: string | null;
    warningDays: number;
    /** Oznaka, ko datum poteka ni določen (privzeto "Nedoločeno"). */
    openEndedLabel?: string;
}) {
    const { t } = useTranslation();
    const status = getExpiryStatus(validTo, warningDays, validFrom);

    switch (status) {
        case 'future':
            return <Badge variant="outline">{t('Future')}</Badge>;
        case 'expired':
            return <Badge variant="secondary">{t('Expired')}</Badge>;
        case 'expiring': {
            const days = differenceInCalendarDays(new Date(validTo!), new Date());
            return <Badge variant="destructive">{t('Expires in :days days', { days: String(days) })}</Badge>;
        }
        case 'indefinite':
            return openEndedLabel
                ? <Badge>{openEndedLabel}</Badge>
                : <Badge variant="outline">{t('Indefinite')}</Badge>;
        default:
            return <Badge>{t('Valid')}</Badge>;
    }
}
