<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Single answer of a socioeconomic form.
 *
 * @property int $id
 * @property int $form_id
 * @property int $field_id
 * @property int $group_index
 * @property mixed $value
 */
#[Fillable(['form_id', 'field_id', 'group_index', 'value'])]
class SocioeconomicAnswer extends Model
{
    /**
     * Database table of the model (Psychopedagogic module prefix).
     *
     * @var string
     */
    protected $table = 'psy_socioeconomic_answers';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'group_index' => 'integer',
            'value' => 'json',
        ];
    }

    /**
     * The form that owns this answer.
     *
     * @return BelongsTo<SocioeconomicForm, $this>
     */
    public function form(): BelongsTo
    {
        return $this->belongsTo(SocioeconomicForm::class, 'form_id');
    }

    /**
     * The field definition that describes this answer.
     *
     * @return BelongsTo<FormField, $this>
     */
    public function field(): BelongsTo
    {
        return $this->belongsTo(FormField::class, 'field_id');
    }
}
