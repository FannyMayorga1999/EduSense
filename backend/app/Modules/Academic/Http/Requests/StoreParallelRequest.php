<?php

namespace App\Modules\Academic\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Validation rules for creating a parallel of a course in an academic term.
 */
class StoreParallelRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('manage_parallels');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    public function rules(): array
    {
        return [
            'course_id' => ['required', 'integer', 'exists:aca_courses,id'],
            'term_id' => ['required', 'integer', 'exists:aca_academic_terms,id'],
            'name' => [
                'required',
                'string',
                'max:10',
                Rule::unique('aca_parallels', 'name')
                    ->where('course_id', $this->input('course_id'))
                    ->where('term_id', $this->input('term_id')),
            ],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:1000'],
            'is_active' => ['boolean'],
        ];
    }
}
