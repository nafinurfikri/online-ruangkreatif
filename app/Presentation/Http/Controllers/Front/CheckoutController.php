<?php

namespace App\Presentation\Http\Controllers\Front;

use App\Application\Checkout\CheckoutService;
use App\Http\Controllers\Controller;
use App\Models\Kelas;
use App\Models\PromoCode;
use App\Models\Setting;
use App\Presentation\Http\Resources\CourseResource;
use App\Services\DuitkuService;
use App\Services\ImageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Inertia\Response as InertiaResponse;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CheckoutService $checkoutService,
        private readonly DuitkuService $duitkuService,
        private readonly ImageService $imageService,
    ) {
    }

    public function show(Request $request, string $slug): Response
    {
        $course = Kelas::query()
            ->with(['category', 'level', 'type', 'user'])
            ->where('slug', $slug)
            ->whereIn('status', [1, Kelas::STATUS_APPROVED])
            ->firstOrFail();

        $alreadyEnrolled = $request->user()
            ->enrollments()
            ->where('kelas_id', $course->id)
            ->exists();

        $promos = PromoCode::query()
            ->where('status', true)
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'discount']);

        $courseResource = CourseResource::make($course)->resolve();
        $courseResource['image'] = $this->imageService->url($courseResource['image'] ?? null);

        return Inertia::render('front/checkout/show', [
            'settings' => $this->prepareSettings(),
            'course' => $courseResource,
            'promos' => $promos,
            'alreadyEnrolled' => $alreadyEnrolled,
        ]);
    }

    public function store(Request $request, string $slug): RedirectResponse|InertiaResponse
    {
        $course = Kelas::query()
            ->where('slug', $slug)
            ->whereIn('status', [1, Kelas::STATUS_APPROVED])
            ->firstOrFail();

        $validated = $request->validate([
            'payment_method' => 'required|in:cash,duitku',
            'promo_code' => 'nullable|string|max:32',
            'payment_channel' => 'nullable|string|max:50',
        ]);

        try {
            $transaction = $this->checkoutService->initiate($request->user(), $course, $validated);
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (\Throwable $throwable) {
            report($throwable);

            throw ValidationException::withMessages([
                'payment_method' => 'Gagal memproses checkout, silakan coba lagi.',
            ]);
        }

        // If payment is already completed
        if ($transaction->status === 'paid') {
            return redirect()
                ->route('dashboard')
                ->with('success', 'Pembelian berhasil! Kursus sudah dapat diakses.');
        }

        // If Duitku payment with payment URL, redirect to intermediate page that will redirect to Duitku
        if ($transaction->payment_method === 'duitku' && $transaction->payment_url) {
            return Inertia::render('front/checkout/duitku-redirect', [
                'paymentUrl' => $transaction->payment_url,
                'transaction' => $transaction,
            ]);
        }

        // For cash payment or other pending transactions, redirect to transaction detail page
        return redirect()
            ->route('user.transactions.show', ['transaction' => $transaction->id])
            ->with('info', 'Transaksi berhasil dibuat. Silakan selesaikan pembayaran.');
    }

    protected function prepareSettings(): ?array
    {
        $settings = Setting::first();

        if (! $settings) {
            return null;
        }

        $data = $settings->toArray();

        foreach (['logo', 'favicon', 'thumbnail', 'home_thumbnail'] as $field) {
            $data[$field] = $this->imageService->url($settings->$field);
        }

        return $data;
    }
}
