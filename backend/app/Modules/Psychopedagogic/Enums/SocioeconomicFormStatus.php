<?php

namespace App\Modules\Psychopedagogic\Enums;

/**
 * Lifecycle status of a socioeconomic form.
 */
enum SocioeconomicFormStatus: string
{
    case Draft = 'draft';
    case Submitted = 'submitted';

    /**
     * Human readable label of the status.
     */
    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft (Borrador)',
            self::Submitted => 'Submitted (Enviada)',
        };
    }
}
