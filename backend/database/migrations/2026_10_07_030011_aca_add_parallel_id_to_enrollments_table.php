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
        Schema::table('aca_enrollments', function (Blueprint $table) {
            $table->foreignId('parallel_id')->nullable()->after('parallel')->constrained('aca_parallels')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('aca_enrollments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('parallel_id');
        });
    }
};
