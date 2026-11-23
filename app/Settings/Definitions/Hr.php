<?php

return [
    'label' => 'Kadrovska evidenca',
    'description' => 'Nastavitve kartice zaposlenega, obveznih sklopov in opozoril o poteku veljavnosti.',
    'parameters' => [
        'expiry_warning_days' => [
            'type' => 'integer',
            'default' => 30,
            'label' => 'Opozori na potek veljavnosti (dni prej)',
            'description' => 'Velja za pogodbe za določen čas, certifikate, usposabljanja, HR dokumente in dovoljenja za delo.',
        ],
        'required_personal' => [
            'type' => 'boolean',
            'default' => true,
            'label' => 'Obvezno: osebni podatki',
            'description' => 'EMŠO, davčna številka in stalni naslov.',
        ],
        'required_contracts' => [
            'type' => 'boolean',
            'default' => true,
            'label' => 'Obvezno: veljavna pogodba',
        ],
        'required_competences' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Obvezno: izobrazba',
        ],
        'required_documents' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Obvezno: vsaj en HR dokument',
        ],
        'required_family' => [
            'type' => 'boolean',
            'default' => true,
            'label' => 'Obvezno: kontakt za nujne primere',
        ],
        'required_permits' => [
            'type' => 'boolean',
            'default' => true,
            'label' => 'Obvezno: dovoljenje za delo za tujce',
            'description' => 'Velja le za državljane držav zunaj EU, EGP in Švice.',
        ],
    ],
];
