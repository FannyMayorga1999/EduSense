<?php

namespace App\Modules\Academic\Enums;

/**
 * Types of a date in the school-day calendar of a term.
 */
enum SchoolDayType: string
{
    case SchoolDay = 'school_day';
    case Holiday = 'holiday';
    case Special = 'special';

    /**
     * Human readable label of the type.
     */
    public function label(): string
    {
        return match ($this) {
            self::SchoolDay => 'School day (Día lectivo)',
            self::Holiday => 'Holiday (Feriado)',
            self::Special => 'Special day (Día especial)',
        };
    }
}
