<?php

use App\Modules\Academic\Http\Controllers\Api\AcademicTermController;
use App\Modules\Academic\Http\Controllers\Api\AttendanceController;
use App\Modules\Academic\Http\Controllers\Api\CourseController;
use App\Modules\Academic\Http\Controllers\Api\EnrollmentController;
use App\Modules\Academic\Http\Controllers\Api\GradeController;
use App\Modules\Academic\Http\Controllers\Api\ParallelController;
use App\Modules\Academic\Http\Controllers\Api\PeriodController;
use App\Modules\Academic\Http\Controllers\Api\SchoolDayController;
use App\Modules\Academic\Http\Controllers\Api\SubjectController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Academic module routes (v1)
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'active'])->prefix('academic')->group(function () {
    Route::get('courses', [CourseController::class, 'index'])->middleware('permission:view_courses')->name('academic.courses.index');
    Route::post('courses', [CourseController::class, 'store'])->middleware('permission:create_courses')->name('academic.courses.store');
    Route::get('courses/{course}', [CourseController::class, 'show'])->middleware('permission:view_courses')->name('academic.courses.show');
    Route::put('courses/{course}', [CourseController::class, 'update'])->middleware('permission:edit_courses')->name('academic.courses.update');
    Route::delete('courses/{course}', [CourseController::class, 'destroy'])->middleware('permission:delete_courses')->name('academic.courses.destroy');

    Route::get('terms', [AcademicTermController::class, 'index'])->middleware('permission:view_terms')->name('academic.terms.index');
    Route::post('terms', [AcademicTermController::class, 'store'])->middleware('permission:create_terms')->name('academic.terms.store');
    Route::get('terms/{term}', [AcademicTermController::class, 'show'])->middleware('permission:view_terms')->name('academic.terms.show');
    Route::get('terms/{term}/structure', [AcademicTermController::class, 'structure'])->middleware('permission:view_terms')->name('academic.terms.structure');
    Route::put('terms/{term}', [AcademicTermController::class, 'update'])->middleware('permission:edit_terms')->name('academic.terms.update');
    Route::delete('terms/{term}', [AcademicTermController::class, 'destroy'])->middleware('permission:delete_terms')->name('academic.terms.destroy');

    Route::get('periods', [PeriodController::class, 'index'])->middleware('permission:view_periods')->name('academic.periods.index');
    Route::post('periods', [PeriodController::class, 'store'])->middleware('permission:create_periods')->name('academic.periods.store');
    Route::get('terms/{term}/periods', [PeriodController::class, 'tree'])->middleware('permission:view_periods')->name('academic.periods.tree');
    Route::get('periods/{period}', [PeriodController::class, 'show'])->middleware('permission:view_periods')->name('academic.periods.show');
    Route::put('periods/{period}', [PeriodController::class, 'update'])->middleware('permission:edit_periods')->name('academic.periods.update');
    Route::delete('periods/{period}', [PeriodController::class, 'destroy'])->middleware('permission:delete_periods')->name('academic.periods.destroy');

    Route::get('school-days', [SchoolDayController::class, 'index'])->middleware('permission:view_school_days')->name('academic.school-days.index');
    Route::post('school-days', [SchoolDayController::class, 'store'])->middleware('permission:manage_school_days')->name('academic.school-days.store');
    Route::post('school-days/generate', [SchoolDayController::class, 'generate'])->middleware('permission:manage_school_days')->name('academic.school-days.generate');
    Route::get('terms/{term}/calendar', [SchoolDayController::class, 'calendar'])->middleware('permission:view_school_days')->name('academic.calendar.show');
    Route::put('school-days/{schoolDay}', [SchoolDayController::class, 'update'])->middleware('permission:manage_school_days')->name('academic.school-days.update');
    Route::delete('school-days/{schoolDay}', [SchoolDayController::class, 'destroy'])->middleware('permission:manage_school_days')->name('academic.school-days.destroy');

    Route::get('parallels', [ParallelController::class, 'index'])->middleware('permission:view_parallels')->name('academic.parallels.index');
    Route::post('parallels', [ParallelController::class, 'store'])->middleware('permission:manage_parallels')->name('academic.parallels.store');
    Route::get('parallels/{parallel}', [ParallelController::class, 'show'])->middleware('permission:view_parallels')->name('academic.parallels.show');
    Route::put('parallels/{parallel}', [ParallelController::class, 'update'])->middleware('permission:manage_parallels')->name('academic.parallels.update');
    Route::delete('parallels/{parallel}', [ParallelController::class, 'destroy'])->middleware('permission:manage_parallels')->name('academic.parallels.destroy');

    Route::get('subjects', [SubjectController::class, 'index'])->middleware('permission:view_subjects')->name('academic.subjects.index');
    Route::post('subjects', [SubjectController::class, 'store'])->middleware('permission:create_subjects')->name('academic.subjects.store');
    Route::get('subjects/{subject}', [SubjectController::class, 'show'])->middleware('permission:view_subjects')->name('academic.subjects.show');
    Route::put('subjects/{subject}', [SubjectController::class, 'update'])->middleware('permission:edit_subjects')->name('academic.subjects.update');
    Route::delete('subjects/{subject}', [SubjectController::class, 'destroy'])->middleware('permission:delete_subjects')->name('academic.subjects.destroy');

    Route::get('enrollments', [EnrollmentController::class, 'index'])->middleware('permission:view_enrollments')->name('academic.enrollments.index');
    Route::post('enrollments', [EnrollmentController::class, 'store'])->middleware('permission:manage_enrollments')->name('academic.enrollments.store');
    Route::post('enrollments/bulk', [EnrollmentController::class, 'bulk'])->middleware('permission:manage_enrollments')->name('academic.enrollments.bulk');
    Route::get('enrollments/roster', [EnrollmentController::class, 'roster'])->middleware('permission:view_enrollments')->name('academic.enrollments.roster');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show'])->middleware('permission:view_enrollments')->name('academic.enrollments.show');
    Route::put('enrollments/{enrollment}', [EnrollmentController::class, 'update'])->middleware('permission:manage_enrollments')->name('academic.enrollments.update');
    Route::delete('enrollments/{enrollment}', [EnrollmentController::class, 'destroy'])->middleware('permission:manage_enrollments')->name('academic.enrollments.destroy');

    Route::get('attendance', [AttendanceController::class, 'index'])->middleware('permission:view_attendance')->name('academic.attendance.index');
    Route::post('attendance', [AttendanceController::class, 'store'])->middleware('permission:record_attendance')->name('academic.attendance.store');
    Route::post('attendance/bulk', [AttendanceController::class, 'storeBulk'])->middleware('permission:record_attendance')->name('academic.attendance.bulk');
    Route::get('attendance/report', [AttendanceController::class, 'report'])->middleware('permission:view_attendance')->name('academic.attendance.report');
    Route::put('attendance/{attendance}', [AttendanceController::class, 'update'])->middleware('permission:record_attendance')->name('academic.attendance.update');
    Route::delete('attendance/{attendance}', [AttendanceController::class, 'destroy'])->middleware('permission:record_attendance')->name('academic.attendance.destroy');

    Route::get('grades', [GradeController::class, 'index'])->middleware('permission:view_grades')->name('academic.grades.index');
    Route::post('grades', [GradeController::class, 'store'])->middleware('permission:create_grades')->name('academic.grades.store');
    Route::post('grades/import', [GradeController::class, 'import'])->middleware('permission:upload_grades')->name('academic.grades.import');
    Route::get('grades/averages', [GradeController::class, 'averages'])->middleware('permission:view_grades')->name('academic.grades.averages');
    Route::get('grades/{grade}', [GradeController::class, 'show'])->middleware('permission:view_grades')->name('academic.grades.show');
    Route::put('grades/{grade}', [GradeController::class, 'update'])->middleware('permission:edit_grades')->name('academic.grades.update');
    Route::delete('grades/{grade}', [GradeController::class, 'destroy'])->middleware('permission:edit_grades')->name('academic.grades.destroy');
});
