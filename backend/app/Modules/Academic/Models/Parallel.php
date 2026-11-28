<?php

namespace App\Modules\Academic\Models;

use Database\Factories\Modules\Academic\Models\ParallelFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Structured parallel of a course within an academic term.
 *
 * @property int $id
 * @property int $course_id
 * @property int $term_id
 * @property string $name
 * @property int|null $capacity
 * @property bool $is_active
 */
#[Fillable(['course_id', 'term_id', 'name', 'capacity', 'is_active'])]
class Parallel extends Model
{
    /** @use HasFactory<ParallelFactory> */
    use HasFactory;

    /**
     * Database table of the model (Academic module prefix).
     *
     * @var string
     */
    protected $table = 'aca_parallels';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * The course (grade) that owns this parallel.
     *
     * @return BelongsTo<Course, $this>
     */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    /**
     * The academic term of this parallel.
     *
     * @return BelongsTo<AcademicTerm, $this>
     */
    public function term(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class, 'term_id');
    }

    /**
     * The enrollments assigned to this parallel.
     *
     * @return HasMany<Enrollment, $this>
     */
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'parallel_id');
    }
}
