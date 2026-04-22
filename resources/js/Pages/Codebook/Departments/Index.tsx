import CodebookPage, { CodebookEntry } from '@/Pages/Codebook/_shared/CodebookPage';
import { useTranslation } from '@/lib/i18n';

interface Props {
    departments: CodebookEntry[];
}

export default function Index({ departments }: Props) {
    const { t } = useTranslation();
    return (
        <CodebookPage
            title={t('Departments')}
            entries={departments}
            routePrefix="codebook-departments"
            permissionPrefix="codebook-departments"
        />
    );
}
