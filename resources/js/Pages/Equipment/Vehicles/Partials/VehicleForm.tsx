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
import { EquipmentItem } from '@/types';

interface TypeRef { id: number; name: string; }

interface Props {
    item?: EquipmentItem;
    categoryId: number;
    types: TypeRef[];
    onClose: () => void;
}

const NONE = '__none__';

export const STATUS_OPTIONS = [
    { value: 'active',        label: 'Aktivna' },
    { value: 'inactive',      label: 'Neaktivna' },
    { value: 'in_repair',     label: 'V popravilu' },
    { value: 'decommissioned', label: 'Izločena' },
];

export default function VehicleForm({ item, categoryId, types, onClose }: Props) {
    const { t } = useTranslation();

    const { data, setData, post, put, errors, processing, transform } = useForm({
        equipment_category_id:   categoryId.toString(),
        equipment_type_id:       item?.equipment_type_id?.toString() ?? NONE,
        name:                    item?.name ?? '',
        registration_number:     item?.registration_number ?? '',
        serial_number:           item?.serial_number ?? '',
        manufacturer:            item?.manufacturer ?? '',
        model:                   item?.model ?? '',
        year_of_manufacture:     item?.year_of_manufacture?.toString() ?? '',
        first_registration_date: item?.first_registration_date ?? '',
        purchase_date:           item?.purchase_date ?? '',
        purchase_price:          item?.purchase_price?.toString() ?? '',
        status:                  item?.status ?? 'active',
        notes:                   item?.notes ?? '',
        is_active:               item?.is_active ?? true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform(d => ({
            ...d,
            equipment_type_id: d.equipment_type_id === NONE ? '' : d.equipment_type_id,
        }));
        if (item) {
            put(route('equipment-vehicles.update', item.id), { onSuccess: onClose });
        } else {
            post(route('equipment-vehicles.store'), { onSuccess: onClose });
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 mt-6">

            {/* Naziv */}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">{t('Name')} *</Label>
                <Input id="name" value={data.name}
                    onChange={e => setData('name', e.target.value)} required />
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>

            {/* Tip | Status */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="equipment_type_id">{t('Type')}</Label>
                    <Select value={data.equipment_type_id} onValueChange={v => setData('equipment_type_id', v)}>
                        <SelectTrigger id="equipment_type_id">
                            <SelectValue placeholder={t('—')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>{t('—')}</SelectItem>
                            {types.map(tp => (
                                <SelectItem key={tp.id} value={tp.id.toString()}>{tp.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.equipment_type_id && <p className="text-xs text-destructive">{errors.equipment_type_id}</p>}
                </div>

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
            </div>

            {/* Znamka | Model */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="manufacturer">{t('Manufacturer')}</Label>
                    <Input id="manufacturer" value={data.manufacturer}
                        onChange={e => setData('manufacturer', e.target.value)} />
                    {errors.manufacturer && <p className="text-xs text-destructive">{errors.manufacturer}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="model">{t('Model')}</Label>
                    <Input id="model" value={data.model}
                        onChange={e => setData('model', e.target.value)} />
                    {errors.model && <p className="text-xs text-destructive">{errors.model}</p>}
                </div>
            </div>

            {/* Letnik | Reg. številka */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="year_of_manufacture">{t('Year')}</Label>
                    <Input id="year_of_manufacture" type="number" min={1900} max={new Date().getFullYear() + 1}
                        value={data.year_of_manufacture}
                        onChange={e => setData('year_of_manufacture', e.target.value)} />
                    {errors.year_of_manufacture && <p className="text-xs text-destructive">{errors.year_of_manufacture}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="registration_number">{t('Registration No.')}</Label>
                    <Input id="registration_number" value={data.registration_number}
                        onChange={e => setData('registration_number', e.target.value)} />
                    {errors.registration_number && <p className="text-xs text-destructive">{errors.registration_number}</p>}
                </div>
            </div>

            {/* VIN/Serijska | Datum prve registracije */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="serial_number">{t('Serial / VIN')}</Label>
                    <Input id="serial_number" value={data.serial_number}
                        onChange={e => setData('serial_number', e.target.value)} />
                    {errors.serial_number && <p className="text-xs text-destructive">{errors.serial_number}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>{t('First Registration')}</Label>
                    <div className="w-fit">
                        <DatePicker value={data.first_registration_date}
                            onChange={v => setData('first_registration_date', v)}
                            fromYear={1950} toYear={new Date().getFullYear() + 1} />
                    </div>
                    {errors.first_registration_date && <p className="text-xs text-destructive">{errors.first_registration_date}</p>}
                </div>
            </div>

            {/* Datum nakupa | Nabavna vrednost */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label>{t('Purchase Date')}</Label>
                    <div className="w-fit">
                        <DatePicker value={data.purchase_date}
                            onChange={v => setData('purchase_date', v)}
                            fromYear={1950} toYear={new Date().getFullYear() + 1} />
                    </div>
                    {errors.purchase_date && <p className="text-xs text-destructive">{errors.purchase_date}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="purchase_price">{t('Purchase Price')}</Label>
                    <Input id="purchase_price" type="number" min={0} step="0.01"
                        value={data.purchase_price}
                        onChange={e => setData('purchase_price', e.target.value)} />
                    {errors.purchase_price && <p className="text-xs text-destructive">{errors.purchase_price}</p>}
                </div>
            </div>

            {/* Opombe */}
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="notes">{t('Notes')}</Label>
                <Textarea id="notes" value={data.notes} rows={3}
                    onChange={e => setData('notes', e.target.value)} />
                {errors.notes && <p className="text-xs text-destructive">{errors.notes}</p>}
            </div>

            <div className="flex items-center gap-2">
                <Checkbox id="is_active" checked={data.is_active}
                    onCheckedChange={v => setData('is_active', !!v)} />
                <Label htmlFor="is_active" className="cursor-pointer">{t('Active')}</Label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
                <Button type="submit" disabled={processing}>
                    {item ? t('Update') : t('Create')}
                </Button>
            </div>
        </form>
    );
}
