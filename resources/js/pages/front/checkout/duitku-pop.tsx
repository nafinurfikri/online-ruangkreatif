import { PageHeader } from '@/components/site/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HomeLayout from '@/layouts/home-layout';
import { Head, router } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface DuitkuPopPageProps {
    transaction: {
        id: number;
        invoice_number: string;
        total: number;
        status: string;
    };
    duitkuReference: string;
    isSandbox: boolean;
}

// Extend window interface for Duitku
declare global {
    interface Window {
        checkout?: {
            process: (
                reference: string,
                options: {
                    defaultLanguage: string;
                    successEvent: (result: unknown) => void;
                    pendingEvent: (result: unknown) => void;
                    errorEvent: (result: unknown) => void;
                    closeEvent: (result: unknown) => void;
                }
            ) => void;
        };
    }
}

export default function DuitkuPopPage({ transaction, duitkuReference, isSandbox }: DuitkuPopPageProps) {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Load Duitku script
        const script = document.createElement('script');
        script.src = isSandbox
            ? 'https://app-sandbox.duitku.com/lib/js/duitku.js'
            : 'https://app-prod.duitku.com/lib/js/duitku.js';
        script.async = true;
        script.onload = () => {
            setIsLoading(false);
            // Auto-open popup after script loads
            setTimeout(openPaymentPopup, 500);
        };
        script.onerror = () => {
            setError('Gagal memuat library Duitku. Silakan refresh halaman.');
            setIsLoading(false);
        };

        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        };
    }, []);

    const openPaymentPopup = () => {
        if (!window.checkout) {
            setError('Duitku checkout tidak tersedia. Silakan refresh halaman.');
            return;
        }

        try {
            window.checkout.process(duitkuReference, {
                defaultLanguage: 'id',
                successEvent: (result) => {
                    console.log('Payment success:', result);
                    // Redirect to transaction detail page
                    router.visit(`/dashboard/transactions/${transaction.id}`, {
                        method: 'get',
                    });
                },
                pendingEvent: (result) => {
                    console.log('Payment pending:', result);
                    // Redirect to transaction detail page
                    router.visit(`/dashboard/transactions/${transaction.id}`, {
                        method: 'get',
                    });
                },
                errorEvent: (result) => {
                    console.error('Payment error:', result);
                    setError('Terjadi kesalahan saat memproses pembayaran.');
                },
                closeEvent: (result) => {
                    console.log('Payment popup closed:', result);
                    // Redirect to transaction detail page
                    router.visit(`/dashboard/transactions/${transaction.id}`, {
                        method: 'get',
                    });
                },
            });
        } catch (err) {
            console.error('Error opening Duitku popup:', err);
            setError('Gagal membuka popup pembayaran.');
        }
    };

    return (
        <>
            <Head title={`Pembayaran - ${transaction.invoice_number}`} />

            <PageHeader
                title="Pembayaran Duitku"
                description="Selesaikan pembayaran Anda melalui Duitku"
            />

            <div className="container mx-auto max-w-2xl px-4 py-12">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-center">Pembayaran Duitku</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center space-y-4 py-12">
                                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                <p className="text-sm text-slate-500">Memuat metode pembayaran...</p>
                            </div>
                        )}

                        {error && (
                            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                                <p className="text-sm text-red-800">{error}</p>
                            </div>
                        )}

                        {!isLoading && !error && (
                            <div className="space-y-4 text-center">
                                <p className="text-sm text-slate-600">
                                    Popup pembayaran akan terbuka secara otomatis.
                                    <br />
                                    Jika tidak terbuka, klik tombol di bawah ini.
                                </p>
                                <Button onClick={openPaymentPopup} className="w-full">
                                    Buka Pembayaran
                                </Button>
                            </div>
                        )}

                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">Invoice</span>
                                <span className="font-medium">{transaction.invoice_number}</span>
                            </div>
                            <div className="mt-2 flex justify-between text-sm">
                                <span className="text-slate-600">Total Pembayaran</span>
                                <span className="font-semibold text-primary">
                                    {new Intl.NumberFormat('id-ID', {
                                        style: 'currency',
                                        currency: 'IDR',
                                        maximumFractionDigits: 0,
                                    }).format(transaction.total)}
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

DuitkuPopPage.layout = (page: React.ReactNode) => <HomeLayout children={page} />;
