<?php

namespace App\Modules\Academic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Academic\Http\Requests\StorePeriodRequest;
use App\Modules\Academic\Http\Requests\UpdatePeriodRequest;
use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use App\Modules\Administration\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * CRUD and tree of the academic sub-periods (quimesters/trimesters/partials).
 */
class PeriodController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    /**
     * Paginated list of sub-periods of an academic year.
     */
    public function index(Request $request): JsonResponse
    {
        $periods = $this->paginateQuery(
            $request,
            Period::query()
                ->with('parent:id,name')
                ->when($request->filled('term_id'), fn ($query) => $query->where('term_id', $request->integer('term_id')))
                ->orderBy('sequence'),
        );

        return $this->success($periods);
    }

    /**
     * Creates a sub-period under an academic year.
     */
    public function store(StorePeriodRequest $request): JsonResponse
    {
        $period = Period::query()->create($request->validated());

        $this->audit->record('periods.create', 'academic', ['period_id' => $period->id, 'term_id' => $period->term_id]);

        return $this->success($period->load('parent:id,name'), 'Period created.', 201);
    }

    /**
     * Returns the period tree of an academic year, grouped by parent.
     */
    public function tree(AcademicTerm $term): JsonResponse
    {
        $periods = Period::query()
            ->where('term_id', $term->id)
            ->with('children')
            ->whereNull('parent_id')
            ->orderBy('sequence')
            ->get();

        return $this->success($periods);
    }

    /**
     * Returns a sub-period.
     */
    public function show(Period $period): JsonResponse
    {
        return $this->success($period->load('parent:id,name', 'children:id,parent_id,name,type,sequence,start_date,end_date'));
    }

    /**
     * Updates a sub-period.
     */
    public function update(UpdatePeriodRequest $request, Period $period): JsonResponse
    {
        $period->update($request->validated());

        $this->audit->record('periods.update', 'academic', ['period_id' => $period->id]);

        return $this->success($period->fresh('parent:id,name'), 'Period updated.');
    }

    /**
     * Deletes a sub-period that has no children.
     */
    public function destroy(Period $period): JsonResponse
    {
        if ($period->children()->exists()) {
            return $this->error('Cannot delete a period with sub-periods.', 422);
        }

        $period->delete();

        $this->audit->record('periods.delete', 'academic', ['period_id' => $period->id]);

        return $this->success(message: 'Period deleted.');
    }
}
