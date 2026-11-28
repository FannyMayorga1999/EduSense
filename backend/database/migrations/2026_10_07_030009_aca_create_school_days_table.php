<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('aca_school_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('term_id')->constrained('aca_academic_terms')->cascadeOnDelete();
            $table->foreignId('period_id')->nullable()->constrained('aca_periods')->nullOnDelete();
            $table->date('date');
            $table->string('type', 20)->default('school_day');
            $table->string('description', 255)->nullable();
            $table->timestamps();

            $table->unique(['term_id', 'date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('aca_school_days');
    }
};
