<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models;

use App\Modules\Academic\Submodules\Students\Models\Student;
use App\Modules\Psychopedagogic\Enums\SocioeconomicFormStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Socioeconomic form filled out for a student.
 *
 * @property int $id
 * @property int $student_id
 * @property int|null $template_id
 * @property string $status
 * @property string|null $submitted_at
 */
#[Fillable(['student_id', 'template_id', 'status', 'submitted_at'])]
class SocioeconomicForm extends Model
{
    /**
     * Database table of the model (Psychopedagogic module prefix).
     *
     * @var string
     */
    protected $table = 'psy_socioeconomic_forms';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
        ];
    }

    /**
     * The student that owns this form.
     *
     * @return BelongsTo<Student, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    /**
     * The template used for this form.
     *
     * @return BelongsTo<SocioeconomicFormTemplate, $this>
     */
    public function template(): BelongsTo
    {
        return $this->belongsTo(SocioeconomicFormTemplate::class, 'template_id');
    }

    /**
     * The answers of the form, ordered by group and field.
     *
     * @return HasMany<SocioeconomicAnswer, $this>
     */
    public function answers(): HasMany
    {
        return $this->hasMany(SocioeconomicAnswer::class, 'form_id')
            ->orderBy('group_index')
            ->orderBy('field_id');
    }

    /**
     * The status as an enum.
     */
    public function statusEnum(): SocioeconomicFormStatus
    {
        return SocioeconomicFormStatus::from($this->status);
    }
}
