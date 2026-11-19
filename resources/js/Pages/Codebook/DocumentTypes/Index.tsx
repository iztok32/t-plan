import CodebookPage, { CodebookEntry } from '@/Pages/Codebook/_shared/CodebookPage';
import { useTranslation } from '@/lib/i18n';

interface Props {
    documentTypes: CodebookEntry[];
}

export default function Index({ documentTypes }: Props) {
    const { t } = useTranslation();
    return (
        <CodebookPage
            title={t('Document types')}
            entries={documentTypes}
            routePrefix="codebook-document-types"
            permissionPrefix="codebook-document-types"
            countLabel={t('Documents')}
        />
    );
}
