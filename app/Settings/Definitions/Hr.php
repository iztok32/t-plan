<?php

return [
    'label' => 'Kadrovska evidenca',
    'description' => 'Nastavitve kartice zaposlenega in opozoril o poteku veljavnosti.',
    'parameters' => [
        'expiry_warning_days' => [
            'type' => 'integer',
            'default' => 30,
            'label' => 'Opozori na potek veljavnosti (dni prej)',
            'description' => 'Velja za pogodbe za določen čas, certifikate, usposabljanja in HR dokumente.',
        ],
    ],
];
