<?php

namespace App\Modules\Academic\Enums;

/**
 * Types of an academic sub-period inside a term (year).
 */
enum PeriodType: string
{
    case Quimester = 'quimester';
    case Trimester = 'trimester';
    case Partial = 'partial';

    /**
     * Human readable label of the type.
     */
    public function label(): string
    {
        return match ($this) {
            self::Quimester => 'Quimester (Quimestre)',
            self::Trimester => 'Trimester (Trimestre)',
            self::Partial => 'Partial (Parcial)',
        };
    }
}
