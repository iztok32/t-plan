import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from '@/lib/i18n';
import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Checkbox } from '@/Components/ui/checkbox';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { PageProps, EquipmentType, EquipmentCategory } from '@/types';

interface Props {
    types: EquipmentType[];
    categories: EquipmentCategory[];
}

export default function Index({ types, categories }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const perms = auth.user?.permissions || [];

    const canCreate = perms.includes('equipment-types.create');
    const canEdit   = perms.includes('equipment-types.edit');
    const canDelete = perms.includes('equipment-types.delete');

    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [editingType, setEditingType] = useState<EquipmentType | undefined>();
    const [deleteId, setDeleteId]       = useState<number | null>(null);
    const [filterCategoryId, setFilterCategoryId] = useState<string>('all');

    const firstCategoryId = categories[0]?.id.toString() ?? '';

    const { data, setData, post, put, errors, processing, reset } = useForm({
        equipment_category_id: firstCategoryId,
        name:        '',
        description: '',
        sort_order:  '0',
        is_active:   true,
    });

    const openCreate = () => {
        reset();
        setData('equipment_category_id', firstCategoryId);
        setEditingType(undefined);
        setIsSheetOpen(true);
    };

    const openEdit = (type: EquipmentType) => {
        setData({
            equipment_category_id: type.category_id.toString(),
            name:        type.name,
            description: type.description ?? '',
            sort_order:  type.sort_order.toString(),
            is_active:   type.is_active,
        });
        setEditingType(type);
        setIsSheetOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingType) {
            put(route('equipment-types.update', editingType.id), {
                onSuccess: () => setIsSheetOpen(false),
            });
        } else {
            post(route('equipment-types.store'), {
                onSuccess: () => setIsSheetOpen(false),
            });
        }
    };

    const confirmDelete = () => {
        if (deleteId) {
            router.delete(route('equipment-types.destroy', deleteId), {
                onSuccess: () => setDeleteId(null),
            });
        }
    };

    const visible = filterCategoryId === 'all'
        ? types
        : types.filter(tp => tp.category_id.toString() === filterCategoryId);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200">
                    {t('Equipment Types')}
                </h2>
            }
        >
            <Head title={t('Equipment Types')} />

            <div className="space-y-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <CardTitle>{t('Equipment Types')}</CardTitle>
                        <div className="flex items-center gap-2">
                            <Select value={filterCategoryId} onValueChange={setFilterCategoryId}>
                                <SelectTrigger className="w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All categories')}</SelectItem>
                                    {categories.map(c => (
                                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {canCreate && (
                                <Button onClick={openCreate} size="sm" className="gap-2">
                                    <Plus className="h-4 w-4" />
                                    {t('Add Type')}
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
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Category')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Description')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Items')}</th>
                                        <th className="px-0 py-2.5 text-left font-medium">{t('Status')}</th>
                                        <th className="px-4 py-2.5 text-right font-medium">{t('Actions')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visible.length > 0 ? visible.map(tp => (
                                        <tr key={tp.id}
                                            className={`border-b transition-colors hover:bg-muted/40 ${tp.deleted_at ? 'opacity-50' : ''}`}>
                                            <td className="px-4 py-2.5 text-sm font-medium">{tp.name}</td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">{tp.category_name}</td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground max-w-xs truncate">
                                                {tp.description ?? '—'}
                                            </td>
                                            <td className="py-2.5 pr-3 text-sm text-muted-foreground">
                                                {tp.equipment_count ?? 0}
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                {tp.is_active ? (
                                                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                                                        {t('Active')}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                        {t('Inactive')}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                <div className="flex justify-end gap-1">
                                                    {canEdit && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7"
                                                            onClick={() => openEdit(tp)}>
                                                            <Edit2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                    {canDelete && (
                                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                                                            onClick={() => setDeleteId(tp.id)}>
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={6} className="py-12 text-center text-muted-foreground text-sm">
                                                {t('No types defined yet.')}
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
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editingType ? t('Edit Type') : t('Add Type')}</SheetTitle>
                        <SheetDescription>
                            {editingType ? t('Update type information.') : t('Create a new equipment type.')}
                        </SheetDescription>
                    </SheetHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 mt-6">

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="equipment_category_id">{t('Category')} *</Label>
                            <Select value={data.equipment_category_id}
                                onValueChange={v => setData('equipment_category_id', v)}>
                                <SelectTrigger id="equipment_category_id"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {categories.map(c => (
                                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.equipment_category_id && <p className="text-xs text-destructive">{errors.equipment_category_id}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="name">{t('Name')} *</Label>
                            <Input id="name" value={data.name}
                                onChange={e => setData('name', e.target.value)} required />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="description">{t('Description')}</Label>
                            <Textarea id="description" value={data.description} rows={3}
                                onChange={e => setData('description', e.target.value)} />
                            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="sort_order">{t('Sort Order')}</Label>
                            <Input id="sort_order" type="number" min={0} value={data.sort_order}
                                onChange={e => setData('sort_order', e.target.value)} className="w-24" />
                            {errors.sort_order && <p className="text-xs text-destructive">{errors.sort_order}</p>}
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox id="is_active" checked={data.is_active}
                                onCheckedChange={v => setData('is_active', !!v)} />
                            <Label htmlFor="is_active" className="cursor-pointer">{t('Active')}</Label>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button type="button" variant="ghost" onClick={() => setIsSheetOpen(false)}>
                                {t('Cancel')}
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {editingType ? t('Update') : t('Create')}
                            </Button>
                        </div>
                    </form>
                </SheetContent>
            </Sheet>

            <Dialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                        <DialogDescription>
                            {t('The type will be deleted. Equipment assigned to it will not be affected.')}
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
