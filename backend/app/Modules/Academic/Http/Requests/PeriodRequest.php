<?php

namespace App\Modules\Academic\Http\Requests;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;

/**
 * Shared validation of academic sub-periods: hierarchy, containment of the
 * dates inside the academic year and no overlap with a sibling period.
 */
abstract class PeriodRequest extends FormRequest
{
    /**
     * The period being updated (null when creating).
     */
    protected function currentPeriod(): ?Period
    {
        $period = $this->route('period');

        return $period instanceof Period ? $period : null;
    }

    /**
     * The academic year the period belongs to.
     */
    protected function termId(): ?int
    {
        return $this->input('term_id') ?? $this->currentPeriod()?->term_id;
    }

    /**
     * Cross-field rules applied after the base rules pass.
     *
     * @return array<int, callable(ValidatorContract): void>
     */
    public function after(): array
    {
        return [
            function (ValidatorContract $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $term = AcademicTerm::query()->find($this->termId());

                if ($term === null) {
                    $validator->errors()->add('term_id', 'The selected term is invalid.');

                    return;
                }

                $this->validateContainment($validator, $term);
                $this->validateHierarchy($validator);
                $this->validateSiblingOverlap($validator, $term);
            },
        ];
    }

    /**
     * The period dates must be contained in the academic year dates.
     */
    protected function validateContainment(ValidatorContract $validator, AcademicTerm $term): void
    {
        $start = Carbon::parse($this->input('start_date'));
        $end = Carbon::parse($this->input('end_date'));

        if ($start->lt($term->start_date) || $start->gt($term->end_date)) {
            $validator->errors()->add('start_date', 'The start date must be within the academic year.');
        }

        if ($end->lt($term->start_date) || $end->gt($term->end_date)) {
            $validator->errors()->add('end_date', 'The end date must be within the academic year.');
        }
    }

    /**
     * Partials require a parent period; quimesters/trimesters must be roots.
     */
    protected function validateHierarchy(ValidatorContract $validator): void
    {
        $type = $this->input('type') ?? $this->currentPeriod()?->type->value;
        $parentId = $this->input('parent_id') ?? $this->currentPeriod()?->parent_id;

        if ($type === 'partial') {
            if ($parentId === null) {
                $validator->errors()->add('parent_id', 'A partial must belong to a quimester or trimester.');

                return;
            }

            $parent = Period::query()->find($parentId);

            if ($parent === null || $parent->term_id !== $this->termId()) {
                $validator->errors()->add('parent_id', 'The selected parent period is invalid.');
            } elseif ($parent->parent_id !== null) {
                $validator->errors()->add('parent_id', 'A partial cannot be nested inside another partial.');
            }

            return;
        }

        if ($parentId !== null) {
            $validator->errors()->add('parent_id', 'A quimester or trimester cannot have a parent period.');
        }
    }

    /**
     * The date range must not overlap another period under the same parent.
     */
    protected function validateSiblingOverlap(ValidatorContract $validator, AcademicTerm $term): void
    {
        $parentId = $this->input('parent_id') ?? $this->currentPeriod()?->parent_id;

        $start = Carbon::parse($this->input('start_date'))->toDateString();
        $end = Carbon::parse($this->input('end_date'))->toDateString();

        $overlaps = Period::query()
            ->where('term_id', $term->id)
            ->when(
                $parentId === null,
                fn ($query) => $query->whereNull('parent_id'),
                fn ($query) => $query->where('parent_id', $parentId),
            )
            ->when($this->currentPeriod(), fn ($query) => $query->where('id', '!=', $this->currentPeriod()->id))
            ->where('start_date', '<=', $end)
            ->where('end_date', '>=', $start)
            ->exists();

        if ($overlaps) {
            $validator->errors()->add('start_date', 'The period overlaps another period in the same level.');
        }
    }

    /**
     * The shared field rules of the period payload.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    protected function periodRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', 'string', 'in:quimester,trimester,partial'],
            'parent_id' => ['nullable', 'integer', 'exists:aca_periods,id'],
            'sequence' => ['required', 'integer', 'min:0'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'weight' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_active' => ['boolean'],
        ];
    }
}
