import { PageHeader } from '@/components/site/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HomeLayout from '@/layouts/home-layout';
import { Head } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

interface DuitkuRedirectPageProps {
    paymentUrl: string;
    transaction: {
        id: number;
        invoice_number: string;
        total: number;
    };
}

export default function DuitkuRedirectPage({ paymentUrl, transaction }: DuitkuRedirectPageProps) {
    useEffect(() => {
        // Redirect to Duitku payment page after a short delay
        const timer = setTimeout(() => {
            window.location.href = paymentUrl;
        }, 1500);

        return () => clearTimeout(timer);
    }, [paymentUrl]);

    return (
        <>
            <Head title={`Pembayaran - ${transaction.invoice_number}`} />

            <PageHeader
                title="Mengarahkan ke Pembayaran"
                description="Anda akan dialihkan ke halaman pembayaran Duitku"
            />

            <div className="container mx-auto max-w-2xl px-4 py-12">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-center">Mengarahkan ke Duitku</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex flex-col items-center justify-center space-y-4 py-12">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p className="text-sm text-slate-500">
                                Mohon tunggu, Anda akan dialihkan ke halaman pembayaran Duitku...
                            </p>
                        </div>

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

                        <div className="text-center">
                            <p className="text-xs text-slate-500">
                                Jika tidak dialihkan secara otomatis,{' '}
                                <a
                                    href={paymentUrl}
                                    className="text-primary underline hover:text-primary/80"
                                >
                                    klik di sini
                                </a>
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

DuitkuRedirectPage.layout = (page: React.ReactNode) => <HomeLayout children={page} />;
