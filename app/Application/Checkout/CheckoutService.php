<?php

namespace App\Application\Checkout;

use App\Models\Enrollment;
use App\Models\Kelas;
use App\Notifications\PaymentPendingNotification;
use App\Models\PromoCode;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DuitkuService;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

class CheckoutService
{
    public function __construct(
        private readonly DuitkuService $duitkuService,
    ) {
    }

    /**
     * @param array{payment_method?: string, promo_code?: string|null, payment_channel?: string|null} $data
     */
    public function initiate(User $user, Kelas $kelas, array $data): Transaction
    {
        // Check if already enrolled
        if (Enrollment::where('user_id', $user->id)->where('kelas_id', $kelas->id)->exists()) {
            throw ValidationException::withMessages([
                'kelas' => 'Kamu sudah terdaftar di kursus ini.',
            ]);
        }

        // Check if there's already a pending transaction for this user and class
        // This prevents duplicate transactions when user clicks checkout multiple times
        $existingPendingTransaction = Transaction::where('user_id', $user->id)
            ->where('kelas_id', $kelas->id)
            ->where('status', 'pending')
            ->whereNull('deleted_at')
            ->first();

        if ($existingPendingTransaction) {
            // If it's a Duitku transaction and not expired yet, return the existing transaction
            if ($existingPendingTransaction->payment_method === 'duitku'
                && $existingPendingTransaction->expired_at
                && $existingPendingTransaction->expired_at->isFuture()) {
                return $existingPendingTransaction;
            }

            // If it's a cash transaction that's still pending, return it
            if ($existingPendingTransaction->payment_method === 'cash') {
                return $existingPendingTransaction;
            }

            // If the transaction is expired, mark it as expired and create a new one
            if ($existingPendingTransaction->expired_at && $existingPendingTransaction->expired_at->isPast()) {
                $existingPendingTransaction->markAsExpired();
            }
        }

        $paymentMethod = $data['payment_method'] ?? 'cash';
        $paymentChannel = $data['payment_channel'] ?? null;
        $promo = null;

        // For Duitku, don't send payment channel to allow user to select on Duitku's page
        if ($paymentMethod === 'duitku') {
            $paymentChannel = null;
        }

        if (!empty($data['promo_code'])) {
            $promo = PromoCode::where('code', strtoupper($data['promo_code']))
                ->where('status', true)
                ->first();

            if (!$promo) {
                throw ValidationException::withMessages([
                    'promo_code' => 'Kode promo tidak ditemukan atau tidak aktif.',
                ]);
            }
        }

        $amount = (float) $kelas->price;
        $discount = min($promo?->discount ?? 0, $amount);
        $baseTotal = max($amount - $discount, 0);

        $adminFeeRate = $this->resolveAdminFeePercentage();
        $shouldApplyAdminFee = $paymentMethod === 'duitku';
        $adminFee = $shouldApplyAdminFee ? round($baseTotal * $adminFeeRate) : 0.0;
        $grandTotal = $baseTotal + $adminFee;

        // Calculate mentor earnings and platform fee
        $mentorFeePercentage = $this->resolveMentorFeePercentage();
        $platformFee = round($baseTotal * $mentorFeePercentage);
        $mentorEarnings = $baseTotal - $platformFee;

        $invoiceNumber = Transaction::generateInvoiceNumber();

        $transaction = Transaction::create([
            'invoice_number' => $invoiceNumber,
            'user_id' => $user->id,
            'kelas_id' => $kelas->id,
            'promo_code_id' => $promo?->id,
            'payment_method' => $paymentMethod,
            'payment_channel' => $paymentMethod === 'duitku' ? $paymentChannel : null,
            'amount' => $amount,
            'discount' => $discount,
            'total' => $grandTotal,
            'admin_fee' => $adminFee,
            'mentor_earnings' => $mentorEarnings,
            'platform_fee' => $platformFee,
            'status' => 'pending',
            'metadata' => [
                'source' => 'inertia_checkout',
            ],
        ]);

        if ($paymentMethod === 'cash') {
            // Cash payments remain pending until admin approval
            $transaction->loadMissing(['user', 'kelas']);
            if ($transaction->user && config('mail.notifications.payment_pending_enabled', true)) {
                $transaction->user->notify(new PaymentPendingNotification($transaction));
            }
        } elseif ($paymentMethod === 'duitku') {
            $duitkuPayload = [
                'merchant_order_id' => $invoiceNumber,
                'payment_amount' => $grandTotal,
                'payment_method' => 'SP', // Default payment method code (ShopeePay), user can select other methods on Duitku's page
                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'customer_phone' => $user->phone ?? '',
                'product_details' => $kelas->title,
                'item_details' => [
                    [
                        'name' => $kelas->title,
                        'price' => $grandTotal,
                        'quantity' => 1,
                    ],
                ],
                'return_url' => route('user.transactions.show', ['transaction' => $transaction->id]),
                'callback_url' => route('duitku.callback'),
            ];

            // Use standard transaction API (not POP) to show all payment methods
            $duitkuResponse = $this->duitkuService->createTransaction($duitkuPayload);

            if (!($duitkuResponse['success'] ?? false)) {
                $transaction->delete();

                throw ValidationException::withMessages([
                    'payment_method' => $duitkuResponse['message'] ?? 'Gagal membuat transaksi Duitku. Silakan coba lagi.',
                ]);
            }

            $duitkuData = $duitkuResponse['data'] ?? [];
            $expiryMinutes = $duitkuData['expiryPeriod'] ?? 1440;
            $expiresAt = now()->addMinutes($expiryMinutes);

            $transaction->update([
                'payment_channel' => $duitkuData['paymentMethod'] ?? $paymentChannel,
                'duitku_reference' => $duitkuData['reference'] ?? null,
                'duitku_merchant_order_id' => $duitkuData['merchantOrderId'] ?? $invoiceNumber,
                'payment_url' => $duitkuData['paymentUrl'] ?? null,
                'expired_at' => $expiresAt,
                'metadata' => array_merge($transaction->metadata ?? [], [
                    'duitku' => $duitkuData,
                    'duitku_original_amount' => (float) ($duitkuData['amount'] ?? $grandTotal),
                ]),
            ]);

            $transaction->refresh();

            // Notify user that payment is pending and provide payment link
            $transaction->loadMissing(['user', 'kelas']);
            if ($transaction->user && config('mail.notifications.payment_pending_enabled', true)) {
                $transaction->user->notify(new PaymentPendingNotification($transaction));
            }
        }

        return $transaction;
    }

    private function resolveMentorFeePercentage(): float
    {
        $fee = Setting::query()->value('mentor_fee_percentage');

        if ($fee === null) {
            return 0.10; // Default 10%
        }

        if (is_numeric($fee)) {
            $numericFee = (float) $fee;
        } else {
            $normalized = preg_replace('/[^0-9,\.]/', '', (string) $fee);
            if ($normalized === null) {
                return 0.10;
            }

            $numericFee = str_contains($normalized, ',')
                ? (float) str_replace(',', '.', $normalized)
                : (float) $normalized;
        }

        return max(0.0, min(100.0, $numericFee)) / 100;
    }

    private function resolveAdminFeePercentage(): float
    {
        $fee = Setting::query()->value('fee');

        if ($fee === null) {
            return 0.0;
        }

        if (is_numeric($fee)) {
            $numericFee = (float) $fee;
        } else {
            $normalized = preg_replace('/[^0-9,\.]/', '', (string) $fee);
            if ($normalized === null) {
                return 0.0;
            }

            $normalized = str_replace('.', '', $normalized);
            $normalized = str_replace(',', '.', $normalized);

            $numericFee = (float) $normalized;
        }

        if (!is_finite($numericFee)) {
            return 0.0;
        }

        $clamped = max(0.0, min($numericFee, 100.0));

        return $clamped / 100;
    }
}
