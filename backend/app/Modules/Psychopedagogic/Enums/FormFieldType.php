<?php

namespace App\Modules\Psychopedagogic\Enums;

/**
 * Field types supported by the database-driven forms.
 */
enum FormFieldType: string
{
    case Text = 'text';
    case Textarea = 'textarea';
    case Number = 'number';
    case Decimal = 'decimal';
    case Date = 'date';
    case Select = 'select';
    case Multiselect = 'multiselect';
    case Radio = 'radio';
    case Checkbox = 'checkbox';
    case Boolean = 'boolean';
    case Currency = 'currency';
    case Phone = 'phone';
    case Email = 'email';

    /**
     * Human readable label of the field type.
     */
    public function label(): string
    {
        return match ($this) {
            self::Text => 'Text (Texto)',
            self::Textarea => 'Textarea (Área de texto)',
            self::Number => 'Number (Número entero)',
            self::Decimal => 'Decimal (Número decimal)',
            self::Date => 'Date (Fecha)',
            self::Select => 'Select (Selección)',
            self::Multiselect => 'Multiselect (Selección múltiple)',
            self::Radio => 'Radio (Opción única)',
            self::Checkbox => 'Checkbox (Casillas)',
            self::Boolean => 'Boolean (Sí/No)',
            self::Currency => 'Currency (Moneda)',
            self::Phone => 'Phone (Teléfono)',
            self::Email => 'Email (Correo)',
        };
    }

    /**
     * Whether the field type requires a list of allowed options.
     */
    public function requiresOptions(): bool
    {
        return in_array($this, [self::Select, self::Multiselect, self::Radio, self::Checkbox], true);
    }
}
