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
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import { PageProps, EquipmentItem, EquipmentStatus } from '@/types';
import VehicleForm, { STATUS_OPTIONS } from './Partials/VehicleForm';

interface TypeRef { id: number; name: string; }

interface Props {
    items: EquipmentItem[];
    types: TypeRef[];
    categoryId: number;
}

const STATUS_VARIANT: Record<EquipmentStatus, string> = {
    active:        'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    inactive:      'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    in_repair:     'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    decommissioned: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300',
};

export default function Index({ items, types, categoryId }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes('equipment-vehicles.create');
    const canEdit   = perms.includes('equipment-vehicles.edit');
    const canDelete = perms.includes('equipment-vehicles.delete');

    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<EquipmentItem | undefined>();
    const [deleteId, setDeleteId]       = useState<number | null>(null);
    const [search, setSearch]           = useState('');

    const openCreate = () => { setEditingItem(undefined); setIsSheetOpen(true); };
    const openEdit   = (item: EquipmentItem) => { setEditingItem(item); setIsSheetOpen(true); };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route('equipment-vehicles.destroy', deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    const statusLabel = (s: EquipmentStatus) =>
        t(STATUS_OPTIONS.find(o => o.value === s)?.label ?? s);

    const q = search.toLowerCase();
    const visible = items.filter(i =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        (i.registration_number ?? '').toLowerCase().includes(q) ||
        (i.manufacturer ?? '').toLowerCase().includes(q) ||
        (i.model ?? '').toLowerCase().includes(q) ||
        (i.type_name ?? '').toLowerCase().includes(q)
    );

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Vehicles & Machines')}
                </h2>
            }
        >
            <Head title={t('Vehicles & Machines')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Vehicles & Machines')}</CardTitle>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('Search...')}
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="pl-8 w-52"
                                />
                            </div>
                            {canCreate && (
                                <Button onClick={openCreate} size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    {t('Add')}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-xs text-muted-foreground">
                                        <th className="px-4 py-2.5 text-left font-medium">{t('Name')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Type')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Manufacturer')} / {t('Model')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Registration No.')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Year')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Status')}</th>
                                        <th className="px-4 py-2.5 text-right font-medium">{t('Actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visible.length > 0 ? visible.map(item => (
                                        <tr key={item.id}
                                            className={`border-b transition-colors hover:bg-muted/40 ${!item.is_active ? 'opacity-50' : ''}`}>
                                            <td className="px-4 py-2.5 text-sm font-medium">{item.name}</td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">
                                                {item.type_name ?? '—'}
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">
                                                {[item.manufacturer, item.model].filter(Boolean).join(' ') || '—'}
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm font-mono">
                                                {item.registration_number ?? '—'}
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">
                                                {item.year_of_manufacture ?? '—'}
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_VARIANT[item.status]}`}>
                                                    {statusLabel(item.status)}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-1">
                                                    {canEdit && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7"
                                                            onClick={() => openEdit(item)}>
                                                            <Edit2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                    {canDelete && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                                                            onClick={() => setDeleteId(item.id)}>
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center text-muted-foreground text-sm">
                                                {search ? t('No results match your search.') : t('No vehicles or machines yet.')}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-xl">
                    <SheetHeader>
                        <SheetTitle>{editingItem ? t('Edit Vehicle / Machine') : t('Add Vehicle / Machine')}</SheetTitle>
                        <SheetDescription>
                            {editingItem ? t('Update equipment information.') : t('Add a new vehicle or machine.')}
                        </SheetDescription>
                    </SheetHeader>
                    <VehicleForm
                        item={editingItem}
                        categoryId={categoryId}
                        types={types}
                        onClose={() => setIsSheetOpen(false)}
                    />
                </SheetContent>
            </Sheet>

            <Dialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                        <DialogDescription>
                            {t('The record will be soft-deleted and can be restored later.')}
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
