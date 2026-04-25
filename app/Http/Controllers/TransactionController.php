<?php

namespace App\Http\Controllers;

use App\Application\Enrollments\Services\EnrollmentService;
use App\Models\Transaction;
use App\Notifications\PaymentFailedNotification;
use App\Services\DuitkuService;
use App\Services\WhatsAppNotificationService;
use App\Notifications\PaymentPaidNotification;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TransactionController extends Controller
{
    protected $duitkuService;

    public function __construct(
        DuitkuService $duitkuService,
        protected EnrollmentService $enrollmentService,
        protected WhatsAppNotificationService $whatsappNotificationService,
    ) {
        $this->duitkuService = $duitkuService;
    }

    // Admin: View all transactions
    public function index()
    {
        $transactions = Transaction::with(['user', 'kelas', 'promoCode'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return Inertia::render('Admin/Transactions/Index', [
            'transactions' => $transactions
        ]);
    }

    // Admin: View transaction detail
    public function show(Transaction $transaction)
    {
        $transaction->load(['user', 'kelas', 'promoCode']);

        return Inertia::render('Admin/Transactions/Show', [
            'transaction' => $transaction
        ]);
    }

    // Admin: Approve transaction (untuk Cash payment)
    public function approve(Transaction $transaction)
    {
        if ($transaction->payment_method !== 'cash') {
            return back()->withErrors(['error' => 'Hanya transaksi Cash yang bisa di-approve manual!']);
        }

        if ($transaction->status !== 'pending') {
            return back()->withErrors(['error' => 'Transaksi sudah diproses!']);
        }

        $transaction->update([
            'status' => 'paid',
            'paid_at' => now(),
        ]);

        $this->autoEnrollIfEligible($transaction);
        $this->whatsappNotificationService->sendClassPurchaseNotification($transaction);

        // Notify user via email about successful payment
        $transaction->loadMissing(['user', 'kelas']);
        if ($transaction->user && config('mail.notifications.payment_success_enabled', true)) {
            $transaction->user->notify(new PaymentPaidNotification($transaction));
        }

        return back()->with('success', 'Transaksi berhasil di-approve!');
    }

    // Admin: Reject transaction (untuk Cash payment)
    public function reject(Transaction $transaction, Request $request)
    {
        if ($transaction->payment_method !== 'cash') {
            return back()->withErrors(['error' => 'Hanya transaksi Cash yang bisa di-reject manual!']);
        }

        if ($transaction->status !== 'pending') {
            return back()->withErrors(['error' => 'Transaksi sudah diproses!']);
        }

        $transaction->update([
            'status' => 'failed',
            'notes' => $request->notes ?? 'Ditolak oleh admin',
        ]);

        // Notify user about failed payment (cash rejected by admin)
        $transaction->loadMissing(['user', 'kelas']);
        if ($transaction->user && config('mail.notifications.payment_failed_enabled', true)) {
            $reason = $transaction->notes ?: 'Transaksi ditolak oleh admin.';
            $transaction->user->notify(new PaymentFailedNotification($transaction, $reason));
        }

        return back()->with('success', 'Transaksi berhasil di-reject!');
    }

    // Webhook Callback dari Duitku
    public function duitkuCallback(Request $request)
    {
        $merchantOrderId = $request->input('merchantOrderId');
        $amount = $request->input('amount');
        $signature = $request->input('signature');

        if (!$this->duitkuService->validateCallbackSignature($merchantOrderId, $amount, $signature)) {
            return response()->json(['success' => false, 'message' => 'Invalid signature'], 400);
        }

        $transaction = Transaction::where('duitku_merchant_order_id', $merchantOrderId)->first();

        if (!$transaction) {
            return response()->json(['success' => false, 'message' => 'Transaction not found'], 404);
        }

        $wasPaid = $transaction->isPaid();
        $resultCode = $request->input('resultCode');

        $updatePayload = [
            'metadata' => array_merge($transaction->metadata ?? [], [
                'duitku_callback' => $request->all(),
            ]),
        ];

        // SUCCESS: 00, PENDING: 01, FAILED: 02
        if ($resultCode === '00' && !$wasPaid) {
            $updatePayload['status'] = 'paid';
            $updatePayload['paid_at'] = now();
        } elseif ($resultCode === '02') {
            $updatePayload['status'] = 'failed';
        }

        $transaction->update($updatePayload);

        // Reload relations for notifications
        $transaction->loadMissing(['user', 'kelas']);

        if ($resultCode === '00' && !$wasPaid) {
            $this->autoEnrollIfEligible($transaction);
            $this->whatsappNotificationService->sendClassPurchaseNotification($transaction);

            // Notify user via email about successful payment
            if ($transaction->user && config('mail.notifications.payment_success_enabled', true)) {
                $transaction->user->notify(new PaymentPaidNotification($transaction));
            }
        } elseif ($resultCode === '02' && $transaction->user) {
            // Notify user about failed payment
            if (config('mail.notifications.payment_failed_enabled', true)) {
                $reason = 'Pembayaran tidak berhasil diproses oleh penyedia pembayaran.';
                $transaction->user->notify(new PaymentFailedNotification($transaction, $reason));
            }
        }

        return response()->json(['success' => true]);
    }

    private function autoEnrollIfEligible(Transaction $transaction): void
    {
        if (!$transaction->user_id || !$transaction->kelas_id) {
            return;
        }

        $this->enrollmentService->enroll(
            userId: $transaction->user_id,
            kelasId: $transaction->kelas_id,
            status: 'active',
        );
    }
}
