<?php

namespace App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Models\SocioeconomicFormTemplate;
use Illuminate\Http\JsonResponse;

/**
 * Returns the database-driven socioeconomic form structure.
 */
class FormTemplateController extends Controller
{
    /**
     * Returns the active template with its ordered sections and fields.
     */
    public function show(): JsonResponse
    {
        $template = SocioeconomicFormTemplate::query()
            ->where('is_active', true)
            ->with(['sections.fields'])
            ->firstOrFail();

        return $this->success($template);
    }
}
