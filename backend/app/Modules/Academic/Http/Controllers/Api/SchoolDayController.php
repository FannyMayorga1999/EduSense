<?php

namespace App\Modules\Academic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Academic\Http\Requests\GenerateSchoolDaysRequest;
use App\Modules\Academic\Http\Requests\StoreSchoolDayRequest;
use App\Modules\Academic\Http\Requests\UpdateSchoolDayRequest;
use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use App\Modules\Academic\Models\SchoolDay;
use App\Modules\Administration\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * School-day calendar of an academic year: single dates, mass generation
 * and the counts per year and sub-period.
 */
class SchoolDayController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    /**
     * Paginated list of calendar dates with their filters.
     */
    public function index(Request $request): JsonResponse
    {
        $days = $this->paginateQuery(
            $request,
            SchoolDay::query()
                ->with('period:id,name')
                ->when($request->filled('term_id'), fn ($query) => $query->where('term_id', $request->integer('term_id')))
                ->when($request->filled('type'), fn ($query) => $query->where('type', $request->string('type')->toString()))
                ->when($request->filled('from'), fn ($query) => $query->whereDate('date', '>=', $request->string('from')->toString()))
                ->when($request->filled('to'), fn ($query) => $query->whereDate('date', '<=', $request->string('to')->toString()))
                ->orderBy('date'),
        );

        return $this->success($days);
    }

    /**
     * Registers a single date (school day, holiday or special day).
     */
    public function store(StoreSchoolDayRequest $request): JsonResponse
    {
        $day = SchoolDay::query()->create($request->validated());

        $this->audit->record('calendar.create', 'academic', ['school_day_id' => $day->id, 'date' => $day->date->toDateString()]);

        return $this->success($day->refresh()->load('period:id,name'), 'School day registered.', 201);
    }

    /**
     * Generates the calendar for a date range on the selected weekdays,
     * skipping the dates that already exist in the term calendar.
     */
    public function generate(GenerateSchoolDaysRequest $request): JsonResponse
    {
        $term = AcademicTerm::query()->findOrFail($request->integer('term_id'));
        $weekdays = array_values(array_unique(array_map('intval', $request->validated('weekdays'))));

        $existing = SchoolDay::query()
            ->where('term_id', $term->id)
            ->pluck('date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->flip();

        $periods = Period::query()->where('term_id', $term->id)->get();

        $created = 0;
        $skipped = 0;
        $cursor = Carbon::parse($request->validated('start_date'));
        $end = Carbon::parse($request->validated('end_date'));

        while ($cursor->lte($end)) {
            if (in_array($cursor->isoWeekday(), $weekdays, true)) {
                if ($existing->has($cursor->toDateString())) {
                    $skipped++;
                } else {
                    SchoolDay::query()->create([
                        'term_id' => $term->id,
                        'period_id' => $this->periodForDate($periods, $cursor)?->id,
                        'date' => $cursor->toDateString(),
                        'type' => 'school_day',
                    ]);

                    $created++;
                }
            }

            $cursor->addDay();
        }

        $this->audit->record('calendar.generate', 'academic', [
            'term_id' => $term->id,
            'created' => $created,
            'skipped' => $skipped,
        ]);

        return $this->success(['created' => $created, 'skipped' => $skipped], 'Calendar generated.');
    }

    /**
     * Calendar summary: totals of the year and counts inside each sub-period.
     */
    public function calendar(AcademicTerm $term): JsonResponse
    {
        $days = SchoolDay::query()->where('term_id', $term->id)->get();

        $periods = Period::query()
            ->where('term_id', $term->id)
            ->orderBy('sequence')
            ->get()
            ->map(fn (Period $period) => [
                'id' => $period->id,
                'parent_id' => $period->parent_id,
                'name' => $period->name,
                'type' => $period->type->value,
                'sequence' => $period->sequence,
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $period->end_date->toDateString(),
                'counts' => SchoolDay::countsByType(
                    $days->filter(fn ($day) => $day->date->between($period->start_date, $period->end_date)),
                ),
            ])
            ->values();

        return $this->success([
            'term_id' => $term->id,
            'totals' => SchoolDay::countsByType($days),
            'periods' => $periods,
        ]);
    }

    /**
     * Reclassifies an existing date (e.g. as a holiday).
     */
    public function update(UpdateSchoolDayRequest $request, SchoolDay $schoolDay): JsonResponse
    {
        $schoolDay->update($request->validated());

        $this->audit->record('calendar.update', 'academic', ['school_day_id' => $schoolDay->id]);

        return $this->success($schoolDay->fresh('period:id,name'), 'School day updated.');
    }

    /**
     * Removes a date from the calendar.
     */
    public function destroy(SchoolDay $schoolDay): JsonResponse
    {
        $schoolDay->delete();

        $this->audit->record('calendar.delete', 'academic', ['school_day_id' => $schoolDay->id]);

        return $this->success(message: 'School day deleted.');
    }

    /**
     * The deepest sub-period containing the given date (partial preferred).
     *
     * @param  Collection<int, Period>  $periods
     */
    protected function periodForDate(Collection $periods, Carbon $date): ?Period
    {
        $containing = $periods->filter(
            fn (Period $period) => ! $date->lt($period->start_date) && ! $date->gt($period->end_date),
        );

        return $containing->first(fn (Period $period) => $period->parent_id !== null)
            ?? $containing->first();
    }
}
