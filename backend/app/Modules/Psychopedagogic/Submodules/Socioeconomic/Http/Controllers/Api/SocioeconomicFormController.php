<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Administration\Services\AuditService;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Requests\StoreSocioeconomicFormRequest;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Requests\UpdateAnswersRequest;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicForm;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Services\SocioeconomicFormService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * CRUD of student socioeconomic forms, section answers and submission.
 */
class SocioeconomicFormController extends Controller
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly SocioeconomicFormService $forms,
    ) {}

    /**
     * Paginated list of socioeconomic forms.
     */
    public function index(Request $request): JsonResponse
    {
        $query = SocioeconomicForm::query()
            ->with(['student:id,first_name,last_name,document_number', 'template:id,name'])
            ->when($request->filled('student_id'), fn ($query) => $query->where('student_id', $request->integer('student_id')))
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')->toString()))
            ->orderByDesc('created_at');

        return $this->success($this->paginateQuery($request, $query));
    }

    /**
     * Creates a draft socioeconomic form for a student.
     */
    public function store(StoreSocioeconomicFormRequest $request): JsonResponse
    {
        $form = $this->forms->create((int) $request->validated('student_id'));

        $this->audit->record('socioeconomic.forms.create', 'psychopedagogic', ['form_id' => $form->id]);

        return $this->success($form->load('student:id,first_name,last_name,document_number'), 'Socioeconomic form created.', 201);
    }

    /**
     * Returns a form with its answers grouped by section.
     */
    public function show(SocioeconomicForm $form): JsonResponse
    {
        return $this->success([
            'form' => $form->load('student:id,first_name,last_name,document_number', 'template:id,name'),
            'answers' => $this->forms->answersGrouped($form),
        ]);
    }

    /**
     * Upserts the answers of a section (and optional repeatable group).
     */
    public function updateAnswers(UpdateAnswersRequest $request, SocioeconomicForm $form): JsonResponse
    {
        $data = $request->validated();

        $answers = $this->forms->upsertAnswers(
            $form,
            (int) $data['section_id'],
            $request->has('group_index') ? (int) $data['group_index'] : null,
            $data['answers'],
        );

        $this->audit->record('socioeconomic.forms.update_answers', 'psychopedagogic', [
            'form_id' => $form->id,
            'section_id' => $data['section_id'],
        ]);

        return $this->success($answers, 'Answers saved.');
    }

    /**
     * Submits the form, validating all required fields.
     */
    public function submit(SocioeconomicForm $form): JsonResponse
    {
        $this->forms->submit($form);

        $this->audit->record('socioeconomic.forms.submit', 'psychopedagogic', ['form_id' => $form->id]);

        return $this->success($form->fresh(['student:id,first_name,last_name,document_number', 'template:id,name']), 'Form submitted.');
    }

    /**
     * Downloads the form as a PDF document.
     */
    public function pdf(SocioeconomicForm $form): Response
    {
        $html = view('socioeconomic.form', [
            'student' => $form->student()->firstOrFail(),
            'form' => $form,
            'status' => match ($form->status) {
                'draft' => 'Borrador',
                default => 'Enviada',
            },
            'sections' => $this->forms->pdfViewData($form),
        ])->render();

        $this->audit->record('socioeconomic.forms.export_pdf', 'psychopedagogic', ['form_id' => $form->id]);

        return Pdf::loadHTML($html)->download("ficha_socioeconomica_{$form->student_id}.pdf");
    }

    /**
     * Deletes a socioeconomic form and its answers.
     */
    public function destroy(SocioeconomicForm $form): JsonResponse
    {
        $form->delete();

        $this->audit->record('socioeconomic.forms.delete', 'psychopedagogic', ['form_id' => $form->id]);

        return $this->success(message: 'Socioeconomic form deleted.');
    }
}
