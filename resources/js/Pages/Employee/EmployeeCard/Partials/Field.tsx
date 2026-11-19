import { Label } from '@/Components/ui/label';
import { Input } from '@/Components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

const NONE = '__none';

export function Field({ label, error, className, children, htmlFor }: {
    label: string;
    error?: string;
    className?: string;
    htmlFor?: string;
    children: React.ReactNode;
}) {
    return (
        <div className={cn('flex flex-col gap-1.5', className)}>
            <Label htmlFor={htmlFor}>{label}</Label>
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
    return <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{children}</h3>;
}

/** Besedilno polje, kjer je prazen niz shranjen kot null. */
export function TextInput({ id, value, onChange, disabled, ...rest }: {
    id: string;
    value: string | null;
    onChange: (value: string | null) => void;
    disabled?: boolean;
} & Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'id'>) {
    return (
        <Input
            id={id}
            value={value ?? ''}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
            {...rest}
        />
    );
}

export function NumberInput({ id, value, onChange, disabled, step = 'any', min, max }: {
    id: string;
    value: number | null;
    onChange: (value: number | null) => void;
    disabled?: boolean;
    step?: string;
    min?: number;
    max?: number;
}) {
    return (
        <Input
            id={id}
            type="number"
            inputMode="decimal"
            step={step}
            min={min}
            max={max}
            value={value ?? ''}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
    );
}

/** Izbira iz šifranta z možnostjo "ni izbrano". */
export function OptionSelect({ id, value, onChange, options, disabled, allowEmpty = true }: {
    id: string;
    value: number | string | null;
    onChange: (value: string | null) => void;
    options: { value: string; label: string }[];
    disabled?: boolean;
    allowEmpty?: boolean;
}) {
    const { t } = useTranslation();

    return (
        <Select
            value={value === null || value === '' ? NONE : String(value)}
            onValueChange={(v) => onChange(v === NONE ? null : v)}
            disabled={disabled}
        >
            <SelectTrigger id={id} className="w-full">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {allowEmpty && <SelectItem value={NONE}>{t('— Not selected —')}</SelectItem>}
                {options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
