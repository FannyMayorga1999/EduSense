<?php

namespace App\Modules\Academic\Http\Requests;

use App\Modules\Academic\Models\AcademicTerm;
use App\Modules\Academic\Models\Period;
use App\Modules\Academic\Models\SchoolDay;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;

/**
 * Validation rules for registering a single date in the school-day calendar.
 */
class StoreSchoolDayRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('manage_school_days');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    public function rules(): array
    {
        return [
            'term_id' => ['required', 'integer', 'exists:aca_academic_terms,id'],
            'date' => ['required', 'date'],
            'type' => ['required', 'string', 'in:school_day,holiday,special'],
            'description' => ['nullable', 'string', 'max:255'],
            'period_id' => ['nullable', 'integer', 'exists:aca_periods,id'],
        ];
    }

    /**
     * The date must belong to the academic year, be unique in its calendar
     * and match the given period's term.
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

                $term = AcademicTerm::query()->find($this->input('term_id'));

                if ($term === null) {
                    return;
                }

                $date = Carbon::parse($this->input('date'));

                if ($date->lt($term->start_date) || $date->gt($term->end_date)) {
                    $validator->errors()->add('date', 'The date must be within the academic year.');
                }

                $duplicates = SchoolDay::query()
                    ->where('term_id', $term->id)
                    ->whereDate('date', $date->toDateString())
                    ->exists();

                if ($duplicates) {
                    $validator->errors()->add('date', 'This date already exists in the calendar of the academic year.');
                }

                if ($this->filled('period_id')) {
                    $period = Period::query()->find($this->input('period_id'));

                    if ($period === null || $period->term_id !== $term->id) {
                        $validator->errors()->add('period_id', 'The selected period is invalid.');
                    }
                }
            },
        ];
    }
}
