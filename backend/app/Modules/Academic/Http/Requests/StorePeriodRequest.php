<?php

namespace App\Modules\Academic\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Gate;

/**
 * Validation rules for creating an academic sub-period.
 */
class StorePeriodRequest extends PeriodRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('create_periods');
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
            ...$this->periodRules(),
        ];
    }
}
