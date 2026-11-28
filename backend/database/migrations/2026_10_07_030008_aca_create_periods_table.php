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
        Schema::create('aca_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('term_id')->constrained('aca_academic_terms')->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('aca_periods')->cascadeOnDelete();
            $table->string('type', 30);
            $table->string('name', 100);
            $table->unsignedInteger('sequence')->default(0);
            $table->date('start_date');
            $table->date('end_date');
            $table->decimal('weight', 5, 2)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['term_id', 'parent_id', 'name']);
            $table->index(['term_id', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('aca_periods');
    }
};
