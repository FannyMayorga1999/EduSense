<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models;

use App\Modules\Psychopedagogic\Enums\FormFieldType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Field definition of a form section, validated by whitelist on submit.
 *
 * @property int $id
 * @property int $section_id
 * @property string $key
 * @property string $label_key
 * @property string $type
 * @property array<int, string>|null $options
 * @property array<int, string>|null $rules
 * @property bool $is_required
 * @property string|null $help_text
 * @property int $sort_order
 */
#[Fillable(['section_id', 'key', 'label_key', 'type', 'options', 'rules', 'is_required', 'help_text', 'sort_order'])]
class FormField extends Model
{
    /**
     * Database table of the model (Psychopedagogic module prefix).
     *
     * @var string
     */
    protected $table = 'psy_form_fields';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'rules' => 'array',
            'is_required' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * The section that owns this field.
     *
     * @return BelongsTo<FormSection, $this>
     */
    public function section(): BelongsTo
    {
        return $this->belongsTo(FormSection::class, 'section_id');
    }

    /**
     * The enum type of the field.
     */
    public function fieldType(): FormFieldType
    {
        return FormFieldType::from($this->type);
    }
}
