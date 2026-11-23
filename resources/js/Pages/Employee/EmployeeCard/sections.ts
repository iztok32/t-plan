/** Oznake sklopov kartice zaposlenega (ključi za prevode). */
export const SECTION_LABELS: Record<string, string> = {
    basic: 'Basic information',
    personal: 'Personal data',
    contracts: 'Employment',
    competences: 'Competences',
    documents: 'Documents',
    family: 'Family and contacts',
    permits: 'Permits and assignments',
};

/** Kaj manjka, ko obvezni sklop ni izpolnjen. */
export const MISSING_HINTS: Record<string, string> = {
    personal: 'EMŠO, tax number or permanent address',
    contracts: 'valid contract',
    competences: 'education',
    documents: 'HR document',
    family: 'emergency contact',
    permits: 'valid work permit',
};
