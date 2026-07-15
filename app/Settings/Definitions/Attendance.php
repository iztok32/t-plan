<?php

return [
    'label' => 'Delovni čas',
    'description' => 'Nastavitve evidence delovnega časa in planiranja.',
    'parameters' => [
        'default_lunch_break_minutes' => [
            'type' => 'integer',
            'default' => 30,
            'label' => 'Privzeto trajanje malice (minute)',
        ],
        'overtime_warning_hours' => [
            'type' => 'integer',
            'default' => 8,
            'label' => 'Opozori pri preseganju delovnih ur na dan',
        ],
        'show_overlap_warning' => [
            'type' => 'boolean',
            'default' => true,
            'label' => 'Opozori na prekrivanje zadolžitev pri planiranju',
        ],
    ],
];
