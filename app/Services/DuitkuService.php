<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class DuitkuService
{
    protected $merchantCode;
    protected $apiKey;
    protected $baseUrl;
    protected $isSandbox;

    public function __construct()
    {
        $this->merchantCode = config('duitku.merchant_code');
        $this->apiKey = config('duitku.api_key');
        $this->isSandbox = config('duitku.sandbox', true);
        $this->baseUrl = $this->isSandbox
            ? 'https://sandbox.duitku.com/webapi/api'
            : 'https://passport.duitku.com/webapi/api';
    }

    /**
     * Create invoice for POP (Payment on Page) integration
     */
    public function createInvoice($data)
    {
        try {
            $merchantOrderId = $data['merchant_order_id'] ?? ('INV-' . time());
            $paymentAmount = $data['payment_amount'];
            $returnUrl = $data['return_url'];
            $callbackUrl = $data['callback_url'];
            $expiryPeriod = $data['expiry_period'] ?? 1440; // 24 hours in minutes

            // Customer details
            $customerVaName = $data['customer_name'];
            $email = $data['customer_email'];
            $phoneNumber = $data['customer_phone'] ?? '';

            // Item details
            $productDetails = $data['product_details'] ?? 'Pembelian Kursus';
            $itemDetails = $data['item_details'] ?? [];

            // POP endpoint
            $popUrl = $this->isSandbox
                ? 'https://api-sandbox.duitku.com/api/merchant/createInvoice'
                : 'https://api-prod.duitku.com/api/merchant/createInvoice';

            // Generate timestamp and signature for POP
            $timestamp = round(microtime(true) * 1000);
            $signature = hash('sha256', $this->merchantCode . $timestamp . $this->apiKey);

            $payload = [
                'merchantCode' => $this->merchantCode,
                'paymentAmount' => $paymentAmount,
                'merchantOrderId' => $merchantOrderId,
                'productDetails' => $productDetails,
                'customerVaName' => $customerVaName,
                'email' => $email,
                'phoneNumber' => $phoneNumber,
                'itemDetails' => $itemDetails,
                'callbackUrl' => $callbackUrl,
                'returnUrl' => $returnUrl,
                'expiryPeriod' => $expiryPeriod,
            ];

            $response = Http::asJson()
                ->withHeaders([
                    'x-duitku-signature' => $signature,
                    'x-duitku-timestamp' => $timestamp,
                    'x-duitku-merchantcode' => $this->merchantCode,
                ])
                ->post($popUrl, $payload);

            if ($response->successful()) {
                $result = $response->json();

                if (isset($result['statusCode']) && $result['statusCode'] === '00') {
                    return [
                        'success' => true,
                        'data' => $result,
                    ];
                }

                Log::error('Duitku POP: Failed to create invoice', [
                    'response' => $result
                ]);

                return [
                    'success' => false,
                    'message' => $result['statusMessage'] ?? 'Failed to create invoice',
                ];
            }

            Log::error('Duitku POP: HTTP error creating invoice', [
                'response' => $response->json()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to create invoice',
            ];
        } catch (\Exception $e) {
            Log::error('Duitku POP: Exception creating invoice', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Get available payment methods
     */
    public function getPaymentMethods($amount = 10000)
    {
        try {
            $datetime = date('Y-m-d H:i:s');
            $signature = hash('sha256', $this->merchantCode . $amount . $datetime . $this->apiKey);

            $response = Http::asJson()->post($this->baseUrl . '/merchant/paymentmethod/getpaymentmethod', [
                'merchantcode' => $this->merchantCode,
                'amount' => $amount,
                'datetime' => $datetime,
                'signature' => $signature,
            ]);

            if ($response->successful()) {
                $result = $response->json();
                return $result['paymentFee'] ?? [];
            }

            Log::error('Duitku: Failed to get payment methods', [
                'response' => $response->json()
            ]);

            return [];
        } catch (\Exception $e) {
            Log::error('Duitku: Exception getting payment methods', [
                'error' => $e->getMessage()
            ]);

            return [];
        }
    }

    /**
     * Create transaction
     */
    public function createTransaction($data)
    {
        try {
            $merchantOrderId = $data['merchant_order_id'] ?? ('INV-' . time());
            $paymentAmount = $data['payment_amount'];
            $paymentMethod = $data['payment_method'] ?? null;
            $returnUrl = $data['return_url'];
            $callbackUrl = $data['callback_url'];
            $expiryPeriod = $data['expiry_period'] ?? 1440; // 24 hours in minutes

            // Customer details
            $customerVaName = $data['customer_name'];
            $email = $data['customer_email'];
            $phoneNumber = $data['customer_phone'] ?? '';

            // Item details
            $productDetails = $data['product_details'] ?? 'Pembelian Kursus';
            $itemDetails = $data['item_details'] ?? [];

            // Generate signature
            $signature = md5($this->merchantCode . $merchantOrderId . $paymentAmount . $this->apiKey);

            $payload = [
                'merchantCode' => $this->merchantCode,
                'paymentAmount' => $paymentAmount,
                'merchantOrderId' => $merchantOrderId,
                'productDetails' => $productDetails,
                'customerVaName' => $customerVaName,
                'email' => $email,
                'phoneNumber' => $phoneNumber,
                'itemDetails' => $itemDetails,
                'callbackUrl' => $callbackUrl,
                'returnUrl' => $returnUrl,
                'signature' => $signature,
                'expiryPeriod' => $expiryPeriod,
            ];

            // Only include paymentMethod if it's provided and not empty
            // If not provided, Duitku will show payment method selection page
            if (!empty($paymentMethod)) {
                $payload['paymentMethod'] = $paymentMethod;
            }

            $response = Http::asJson()->post($this->baseUrl . '/merchant/v2/inquiry', $payload);

            if ($response->successful()) {
                $result = $response->json();

                if (isset($result['statusCode']) && $result['statusCode'] === '00') {
                    return [
                        'success' => true,
                        'data' => $result,
                    ];
                }

                Log::error('Duitku: Failed to create transaction', [
                    'response' => $result
                ]);

                return [
                    'success' => false,
                    'message' => $result['statusMessage'] ?? 'Failed to create transaction',
                ];
            }

            Log::error('Duitku: HTTP error creating transaction', [
                'response' => $response->json()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to create transaction',
            ];
        } catch (\Exception $e) {
            Log::error('Duitku: Exception creating transaction', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Check transaction status
     */
    public function checkTransactionStatus($merchantOrderId)
    {
        try {
            $signature = md5($this->merchantCode . $merchantOrderId . $this->apiKey);

            $response = Http::asJson()->post($this->baseUrl . '/merchant/transactionStatus', [
                'merchantCode' => $this->merchantCode,
                'merchantOrderId' => $merchantOrderId,
                'signature' => $signature,
            ]);

            if ($response->successful()) {
                return $response->json();
            }

            return null;
        } catch (\Exception $e) {
            Log::error('Duitku: Exception checking transaction status', [
                'error' => $e->getMessage()
            ]);

            return null;
        }
    }

    /**
     * Validate callback signature
     */
    public function validateCallbackSignature($merchantOrderId, $amount, $signature)
    {
        $calculatedSignature = md5($this->merchantCode . $amount . $merchantOrderId . $this->apiKey);

        return $signature === $calculatedSignature;
    }
}
