<?php

namespace App\Modules\Academic\Models;

use App\Modules\Academic\Enums\PeriodType;
use Database\Factories\Modules\Academic\Models\PeriodFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Hierarchical sub-period (quimester/trimester or partial) of an academic term.
 *
 * @property int $id
 * @property int $term_id
 * @property int|null $parent_id
 * @property PeriodType $type
 * @property string $name
 * @property int $sequence
 * @property Carbon $start_date
 * @property Carbon $end_date
 * @property float|null $weight
 * @property bool $is_active
 */
#[Fillable(['term_id', 'parent_id', 'type', 'name', 'sequence', 'start_date', 'end_date', 'weight', 'is_active'])]
class Period extends Model
{
    /** @use HasFactory<PeriodFactory> */
    use HasFactory;

    /**
     * Database table of the model (Academic module prefix).
     *
     * @var string
     */
    protected $table = 'aca_periods';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => PeriodType::class,
            'sequence' => 'integer',
            'start_date' => 'date',
            'end_date' => 'date',
            'weight' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    /**
     * The academic term that owns this period.
     *
     * @return BelongsTo<AcademicTerm, $this>
     */
    public function term(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class, 'term_id');
    }

    /**
     * The parent period (null for quimesters/trimesters).
     *
     * @return BelongsTo<Period, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * The child periods (partials of this quimester/trimester).
     *
     * @return HasMany<Period, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sequence');
    }

    /**
     * The school days linked to this period.
     *
     * @return HasMany<SchoolDay, $this>
     */
    public function schoolDays(): HasMany
    {
        return $this->hasMany(SchoolDay::class, 'period_id');
    }
}
