<?php

return [
    'label' => 'Splošno',
    'description' => 'Osnovne nastavitve aplikacije.',
    'parameters' => [
        'company_name' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Naziv podjetja',
            'description' => 'Prikazan naziv podjetja/naročnika v aplikaciji.',
        ],
        'default_country_code' => [
            'type' => 'select',
            'default' => 'SI',
            'label' => 'Privzeta država (prazniki, koledar)',
            'options' => [
                'SI' => 'Slovenija',
                'AT' => 'Avstrija',
                'HR' => 'Hrvaška',
                'IT' => 'Italija',
                'DE' => 'Nemčija',
            ],
        ],
        'date_format' => [
            'type' => 'select',
            'default' => 'dd.MM.yyyy',
            'label' => 'Format prikaza datuma',
            'options' => [
                'dd.MM.yyyy' => 'dd.MM.yyyy',
                'yyyy-MM-dd' => 'yyyy-MM-dd',
            ],
        ],
    ],
];
