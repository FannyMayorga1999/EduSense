<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Requests;

use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicForm;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * Validation rules for creating a socioeconomic form.
 */
class StoreSocioeconomicFormRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Gate::allows('edit_socioeconomic');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string|ValidationRule>>
     */
    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', Rule::exists('std_students', 'id')],
        ];
    }

    /**
     * Ensures the student does not already have a socioeconomic form.
     */
    public function after(): array
    {
        return [
            function ($validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $exists = SocioeconomicForm::query()
                    ->where('student_id', $this->input('student_id'))
                    ->exists();

                if ($exists) {
                    $validator->errors()->add('student_id', 'The student already has a socioeconomic form.');
                }
            },
        ];
    }
}
