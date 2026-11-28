<?php

namespace App\Modules\Academic\Http\Requests;

use App\Modules\Academic\Models\AcademicTerm;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;

/**
 * Validation rules for the mass generation of the school-day calendar.
 */
class GenerateSchoolDaysRequest extends FormRequest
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
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'weekdays' => ['required', 'array', 'min:1'],
            'weekdays.*' => ['integer', 'between:1,7'],
        ];
    }

    /**
     * The generation range must fall inside the academic year.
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

                $start = Carbon::parse($this->input('start_date'));
                $end = Carbon::parse($this->input('end_date'));

                if ($start->lt($term->start_date) || $end->gt($term->end_date)) {
                    $validator->errors()->add('start_date', 'The range must be within the academic year.');
                }
            },
        ];
    }
}
