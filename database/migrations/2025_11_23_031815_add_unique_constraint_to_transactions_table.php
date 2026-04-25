<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Add mentor_earnings and platform_fee columns if they don't exist
        Schema::table('transactions', function (Blueprint $table) {
            if (!Schema::hasColumn('transactions', 'mentor_earnings')) {
                $table->decimal('mentor_earnings', 15, 2)->default(0)->after('admin_fee');
            }
            if (!Schema::hasColumn('transactions', 'platform_fee')) {
                $table->decimal('platform_fee', 15, 2)->default(0)->after('mentor_earnings');
            }
        });

        // Clean up duplicate pending transactions (keep the latest one for each user+kelas)
        DB::statement("
            DELETE t1 FROM transactions t1
            INNER JOIN transactions t2
            WHERE t1.user_id = t2.user_id
            AND t1.kelas_id = t2.kelas_id
            AND t1.status = 'pending'
            AND t2.status = 'pending'
            AND t1.id < t2.id
            AND t1.deleted_at IS NULL
            AND t2.deleted_at IS NULL
        ");

        // Add composite index for better query performance and duplicate detection
        Schema::table('transactions', function (Blueprint $table) {
            $table->index(['user_id', 'kelas_id', 'status'], 'idx_user_kelas_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex('idx_user_kelas_status');

            if (Schema::hasColumn('transactions', 'platform_fee')) {
                $table->dropColumn('platform_fee');
            }
            if (Schema::hasColumn('transactions', 'mentor_earnings')) {
                $table->dropColumn('mentor_earnings');
            }
        });
    }
};
