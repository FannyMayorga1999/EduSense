<?php

namespace App\Modules\Academic\Models;

use App\Modules\Academic\Enums\SchoolDayType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Calendar entry of an academic term (school day, holiday or special day).
 *
 * @property int $id
 * @property int $term_id
 * @property int|null $period_id
 * @property Carbon $date
 * @property SchoolDayType $type
 * @property string|null $description
 */
#[Fillable(['term_id', 'period_id', 'date', 'type', 'description'])]
class SchoolDay extends Model
{
    /**
     * Database table of the model (Academic module prefix).
     *
     * @var string
     */
    protected $table = 'aca_school_days';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'type' => SchoolDayType::class,
        ];
    }

    /**
     * The academic term that owns this calendar entry.
     *
     * @return BelongsTo<AcademicTerm, $this>
     */
    public function term(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class, 'term_id');
    }

    /**
     * The sub-period that owns this entry (informational).
     *
     * @return BelongsTo<Period, $this>
     */
    public function period(): BelongsTo
    {
        return $this->belongsTo(Period::class, 'period_id');
    }

    /**
     * Counts the given entries by type, always reporting every type key.
     *
     * @param  Collection<int, SchoolDay>  $days
     * @return array{school_day: int, holiday: int, special: int}
     */
    public static function countsByType(Collection $days): array
    {
        $counts = array_fill_keys(array_map(fn (SchoolDayType $type) => $type->value, SchoolDayType::cases()), 0);

        foreach ($days as $day) {
            $counts[$day->type->value]++;
        }

        return $counts;
    }
}
