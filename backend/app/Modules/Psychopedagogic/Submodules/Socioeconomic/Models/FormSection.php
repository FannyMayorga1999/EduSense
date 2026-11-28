<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Ordered section of a form template, optionally repeatable.
 *
 * @property int $id
 * @property int $form_template_id
 * @property string $label_key
 * @property int $sort_order
 * @property bool $is_repeatable
 * @property int|null $max_repeats
 */
#[Fillable(['form_template_id', 'label_key', 'sort_order', 'is_repeatable', 'max_repeats'])]
class FormSection extends Model
{
    /**
     * Database table of the model (Psychopedagogic module prefix).
     *
     * @var string
     */
    protected $table = 'psy_form_sections';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_repeatable' => 'boolean',
            'max_repeats' => 'integer',
        ];
    }

    /**
     * The template that owns this section.
     *
     * @return BelongsTo<SocioeconomicFormTemplate, $this>
     */
    public function template(): BelongsTo
    {
        return $this->belongsTo(SocioeconomicFormTemplate::class, 'form_template_id');
    }

    /**
     * The ordered fields of the section.
     *
     * @return HasMany<FormField, $this>
     */
    public function fields(): HasMany
    {
        return $this->hasMany(FormField::class, 'section_id')->orderBy('sort_order');
    }
}
