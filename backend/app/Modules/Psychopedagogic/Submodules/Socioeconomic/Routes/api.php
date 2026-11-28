<?php

use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Controllers\Api\FormTemplateController;
use App\Modules\Psychopedagogic\Submodules\Socioeconomic\Http\Controllers\Api\SocioeconomicFormController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Socioeconomic submodule API routes
|--------------------------------------------------------------------------
*/

Route::prefix('socioeconomic')->group(function () {
    Route::get('form-template', [FormTemplateController::class, 'show'])
        ->middleware('permission:view_socioeconomic')
        ->name('socioeconomic.form-template.show');

    Route::get('forms', [SocioeconomicFormController::class, 'index'])
        ->middleware('permission:view_socioeconomic')
        ->name('socioeconomic.forms.index');
    Route::post('forms', [SocioeconomicFormController::class, 'store'])
        ->middleware('permission:edit_socioeconomic')
        ->name('socioeconomic.forms.store');
    Route::get('forms/{form}', [SocioeconomicFormController::class, 'show'])
        ->middleware('permission:view_socioeconomic')
        ->name('socioeconomic.forms.show');
    Route::get('forms/{form}/pdf', [SocioeconomicFormController::class, 'pdf'])
        ->middleware('permission:export_socioeconomic')
        ->name('socioeconomic.forms.pdf');
    Route::put('forms/{form}/answers', [SocioeconomicFormController::class, 'updateAnswers'])
        ->middleware('permission:edit_socioeconomic')
        ->name('socioeconomic.forms.update-answers');
    Route::post('forms/{form}/submit', [SocioeconomicFormController::class, 'submit'])
        ->middleware('permission:edit_socioeconomic')
        ->name('socioeconomic.forms.submit');
    Route::delete('forms/{form}', [SocioeconomicFormController::class, 'destroy'])
        ->middleware('permission:edit_socioeconomic')
        ->name('socioeconomic.forms.destroy');
});
