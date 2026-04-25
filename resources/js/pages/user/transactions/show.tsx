import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import AppLayout from '@/layouts/app-layout';
import type { TransactionDetail, TripayInstruction } from '@/types/transaction';
import { Head, Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    Banknote,
    CalendarCheck,
    Clock,
    CreditCard,
    Hash,
    QrCode,
} from 'lucide-react';
import type { ReactNode } from 'react';

interface TransactionDetailPageProps {
    transaction: TransactionDetail;
}

const STATUS_STYLES: Record<
    string,
    {
        pill: string;
    }
> = {
    paid: {
        pill: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    },
    pending: {
        pill: 'border-amber-100 bg-amber-50 text-[1B211A]',
    },
    expired: {
        pill: 'border-slate-200 bg-slate-200 text-slate-600',
    },
    failed: {
        pill: 'border-rose-100 bg-rose-50 text-rose-700',
    },
    refund: {
        pill: 'border-purple-100 bg-purple-50 text-[#8EBE2C]',
    },
};

const DEFAULT_STATUS_STYLE = {
    pill: 'border-slate-200 bg-slate-200 text-slate-600',
};

const currency = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
});

const copyAccountNumber = async (e?: React.MouseEvent<HTMLElement>) => {
  if (!e) return;

  e.preventDefault();
  e.stopPropagation();

  const accountElement = document.getElementById("accountNumber") as HTMLDivElement | null;
  const button = e.currentTarget as HTMLElement;

  if (accountElement && button) {
    try {
      await navigator.clipboard.writeText(accountElement.innerText);

      // Create toast notification (warning style)
      const toast = document.createElement('div');
      toast.id = 'copy-toast';
      toast.className = 'fixed top-4 right-4 z-50 bg-[#f8bf08] text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-2 opacity-0 transform translate-x-full transition-all duration-300';
      toast.innerHTML = `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <span>Account number copied!</span>
      `;
      document.body.appendChild(toast);

      // Animate in
      setTimeout(() => {
        toast.classList.remove('opacity-0', 'translate-x-full');
      }, 100);

      // Animate out after 2s
      setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-x-full');
        setTimeout(() => toast.remove(), 300);
      }, 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }
};

function renderInstructions(instructions?: TripayInstruction[] | null, paymentMethod?: string, transaction?: TransactionDetail, totalToPay?: number) {
    // Show manual transfer instructions for cash payment
    if (paymentMethod?.toLowerCase() === 'cash') {
        return (
            <Card className="border-[#8ebe2c] bg-white shadow-sm">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-xl font-semibold text-[1B211A]">
                        Instruksi Transfer Manual
                    </CardTitle>
                    <p className="text-sm text-[1B211A]">
                        Silakan lakukan transfer ke rekening berikut dan konfirmasi pembayaran setelah transfer.
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid divide-y divide-[#8ebe2c]">
                        <div className="pt-0 pb-3">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                
                                {/* Bank Section */}
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-[1B211A]">Bank Mandiri</Label>
                                    <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm h-15">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white p-1">
                                            <img src="https://upload.wikimedia.org/wikipedia/en/f/fa/Bank_Mandiri_logo.svg" 
                                                alt="Logo Mandiri"
                                                className="h-12 w-12 object-contain"
                                            />
                                        </div>
                                        <div>
                                            <p className="text-xs text-[1B211A]">a/n PT. Techno Innovation Group</p>
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Account Number Section */}
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-black">Nomor Rekening</Label>
                                    <div className="bg-white p-1 rounded-xl shadow-sm flex items-center justify-between gap-1 h-15">
                                        <p id="accountNumber" className="text-2xl font-mono font-bold text-[1B211A] tracking-wider mx-auto flex-1 text-center">
                                            1150040404123
                                        </p>
                                        <button onClick={copyAccountNumber} className="bg-white text-[#808080] rounded-lg hover:text-[#d3d3d3] transition-colors p-2">
                                            <ion-icon name="copy-outline" className="copy-icon cursor-pointer w-5 h-5"/>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    
                        <div className="p-2">
                            <Button 
                                type="button" 
                                variant="outline" 
                                className="w-full border-[#8ebe2c] text-[#8ebe2c] hover:bg-[#8ebe2c] hover:text-white font-semibold"
                                onClick={() => {
                                    const message = `Halo, saya sudah transfer untuk invoice ${transaction?.invoiceNumber} sebesar ${currency.format(totalToPay)} ke Mandiri 1150040404123. Mohon konfirmasinya.`;
                                    window.open(`https://wa.me/6285180600560?text=${encodeURIComponent(message)}`, '_blank');
                                }}
                            >
                                Konfirmasi via WhatsApp
                            </Button>
                        </div> 
                    
                        <div className="pt-0">
                            <div className="space-y-3">
                                <div className="bg-white/80 rounded-xl p-4 shadow-sm">
                                    <h5 className="font-semibold text-[1B211A] mb-2">Catatan Penting:</h5>
                                    <ul className="space-y-1 text-sm text-[1B211A]">
                                        <li className="flex items-start gap-2">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#8ebe2c] flex-shrink-0" />
                                            Transfer sesuai jumlah yang tertera di atas
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#8ebe2c] flex-shrink-0" />
                                            Simpan bukti transfer (screenshot)
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#8ebe2c] flex-shrink-0" />
                                            Konfirmasi pembayaran dalam 1x24 jam
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    // Show Tripay instructions if available
    if (!instructions || instructions.length === 0) {
        return null;
    }

    return (
        <Card className="border border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-2">
                <CardTitle>Instruksi Pembayaran</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {instructions.map((instruction) => (
                    <div key={instruction.title} className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
                        <h3 className="text-base font-semibold text-slate-900">{instruction.title}</h3>
                        <ol className="space-y-2 text-sm text-slate-600">
                            {instruction.steps.map((step, index) => (
                                <li key={index} className="flex gap-3">
                                    <span className="font-semibold text-slate-500">{index + 1}.</span>
                                    <span dangerouslySetInnerHTML={{ __html: step }} />
                                </li>
                            ))}
                        </ol>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}

export default function TransactionDetailPage({ transaction }: TransactionDetailPageProps) {
    const statusKey = transaction.status.toLowerCase();
    const statusStyle = STATUS_STYLES[statusKey] ?? DEFAULT_STATUS_STYLE;
    const isPaid = statusKey === 'paid';
    const createdAtLabel = transaction.createdAt
        ? new Date(transaction.createdAt).toLocaleString('id-ID')
        : '-';
    const paidAtLabel = transaction.paidAt ? new Date(transaction.paidAt).toLocaleString('id-ID') : null;
    const expiredAtLabel = transaction.expiredAt
        ? new Date(transaction.expiredAt).toLocaleString('id-ID')
        : null;
    const courseTitle = transaction.course?.title ?? 'Detail Kelas';
    const courseSlug = transaction.course?.slug ?? null;
    const courseImage = transaction.course?.image ?? null;
    const courseInitials = courseTitle.slice(0, 2).toUpperCase();

    const breakdown: Array<{ label: string; value: string }> = [
        { label: 'Harga Kelas', value: currency.format(transaction.amount) },
    ];

    if (transaction.discount && transaction.discount > 0) {
        breakdown.push({ label: 'Diskon', value: `- ${currency.format(transaction.discount)}` });
    }

    const subtotal = Math.max(transaction.amount - transaction.discount, 0);
    const totalToPay = transaction.total ?? subtotal + (transaction.adminFee ?? 0);

    const detailRows: Array<{ label: string; value: ReactNode; icon: LucideIcon }> = [
        {
            label: 'Metode Pembayaran',
            value: transaction.paymentMethod ? transaction.paymentMethod.toUpperCase() : '-',
            icon: CreditCard,
        },
    ];

    if (transaction.paymentChannel) {
        detailRows.push({
            label: 'Kanal Pembayaran',
            value: transaction.paymentChannel,
            icon: QrCode,
        });
    }

    if (transaction.tripayReference) {
        detailRows.push({
            label: 'Tripay Reference',
            value: transaction.tripayReference,
            icon: Hash,
        });
    }

    detailRows.push({
        label: 'Status',
        value: (
            <Badge
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle.pill}`}
            >
                {transaction.status}
            </Badge>
        ),
        icon: Banknote,
    });

    if (paidAtLabel) {
        detailRows.push({
            label: 'Dibayar pada',
            value: paidAtLabel,
            icon: CalendarCheck,
        });
    }

    if (expiredAtLabel) {
        detailRows.push({
            label: 'Kadaluarsa',
            value: expiredAtLabel,
            icon: Clock,
        });
    }

    const timelineItems = [
        {
            title: 'Invoice dibuat',
            timestamp: createdAtLabel,
            description: 'Transaksi berhasil tercatat di sistem',
        },
        {
            title: 'Pembayaran diterima',
            timestamp: paidAtLabel ?? 'Belum dibayar',
            description: paidAtLabel
                ? 'Pembayaran sudah diverifikasi'
                : 'Menunggu konfirmasi pembayaran',
        },
        {
            title: 'Kadaluarsa',
            timestamp: expiredAtLabel ?? 'Belum kadaluarsa',
            description: expiredAtLabel
                ? 'Transaksi melewati batas waktu'
                : 'Masih dalam periode aktif',
        },
    ];

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Dashboard', href: route('dashboard') },
                { title: 'Histori Transaksi', href: route('user.transactions') },
                { title: transaction.invoiceNumber, href: route('user.transactions.show', { transaction: transaction.id }) },
            ]}
        >
            <Head title={`Transaksi ${transaction.invoiceNumber}`} />

            <div className="space-y-6 pb-16">
                <Card className="border border-muted-foreground/20 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-6 py-6 sm:px-8">
                        <div className="space-y-2">
                            <p className="text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">Transaksi</p>
                            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-[2.3rem]">
                                {transaction.invoiceNumber}
                            </h1>
                            <p className="max-w-xl text-sm text-muted-foreground">
                                Lihat status pembayaran, instruksi, dan detail transaksi kelas Anda.
                            </p>
                        </div>
                        <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground sm:items-end">
                            <Badge className={`rounded-full border px-4 py-1 text-sm font-semibold capitalize ${statusStyle.pill}`}>
                                {transaction.status}
                            </Badge>
                            <span>Dibuat pada {createdAtLabel}</span>
                        </div>
                    </div>
                    <div className="grid gap-6 bg-white p-6 sm:p-8 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
                        <div className="space-y-6">
                            {/* 1. PAYMENT SUMMARY */}
                            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <p className="text-xs uppercase tracking-wide text-slate-500">
                                            Total yang harus dibayar
                                        </p>
                                        <p className="text-3xl font-semibold text-slate-900 sm:text-4xl">
                                            {currency.format(totalToPay)}
                                        </p>
                                    </div>
                                    
                                    {transaction.paymentUrl && !isPaid ? (
                                        <Button asChild size="lg">
                                            <a href={transaction.paymentUrl} target="_blank" rel="noopener noreferrer">
                                                Bayar Sekarang
                                            </a>
                                        </Button>
                                    ) : null}
                                </div>

                                <div className="mt-6 space-y-3 text-sm">
                                    {breakdown.map((item) => (
                                        <div key={item.label} className="flex items-center justify-between">
                                            <span className="text-slate-500">{item.label}</span>
                                            <span className="font-semibold text-slate-900">{item.value}</span>
                                        </div>
                                    ))}
                                    {transaction.adminFee ? (
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-slate-500">Biaya Admin</span>
                                            <span className="font-semibold text-slate-900">
                                                {currency.format(transaction.adminFee)}
                                            </span>
                                        </div>
                                    ) : null}
                                    <Separator className="my-4" />
                                    <div className="flex items-center justify-between text-base font-semibold text-slate-900">
                                        <span>Total Pembayaran</span>
                                        <span>{currency.format(totalToPay)}</span>
                                    </div>
                                </div>

                                <Separator className="my-6" />

                                <div className="grid gap-3">
                                    {detailRows.map((item) => (
                                        <InfoRow key={item.label} label={item.label} value={item.value} icon={item.icon} />
                                    ))}
                                </div>
                            </div>

                            {/* 2. INSTRUCTIONS - MOVED BEFORE TIMELINE */}
                            {renderInstructions(transaction.paymentInstructions, transaction.paymentMethod, transaction, totalToPay)}

                            
                            {/* <Card className="border border-slate-200 bg-slate-50/60">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base font-semibold text-slate-900">
                                        Timeline Transaksi
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    {timelineItems.map((item, index) => (
                                        <div key={item.title} className="relative pl-6 text-sm">
                                            {index !== timelineItems.length - 1 ? (
                                                <span className="absolute left-1 top-5 h-full w-px bg-slate-200" />
                                            ) : null}
                                            <span className="absolute left-0 top-2 h-2.5 w-2.5 rounded-full bg-[#8EBE2C]" />
                                            <div className="font-semibold text-slate-900">{item.title}</div>
                                            <div className="text-xs text-muted-foreground">{item.timestamp}</div>
                                            <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card> */}
                        </div>

                        {/* SIDEBAR */}
                        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
                            <div className="flex flex-col gap-4">
                                <div className="flex items-start gap-4">
                                    {courseImage ? (
                                        <img
                                            src={courseImage}
                                            alt={courseTitle}
                                            className="h-16 w-16 rounded-2xl object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-sm font-semibold text-slate-500">
                                            {courseInitials}
                                        </div>
                                    )}
                                    <div className="space-y-1">
                                        <h2 className="text-base font-semibold text-slate-900">
                                            {courseSlug ? (
                                                <Link
                                                    href={`/courses/${courseSlug}`}
                                                    className="transition-colors hover:text-[#8EBE2C]"
                                                    prefetch
                                                >
                                                    {courseTitle}
                                                </Link>
                                            ) : (
                                                courseTitle
                                            )}
                                        </h2>
                                        <p className="text-xs text-slate-500">Invoice: {transaction.invoiceNumber}</p>
                                    </div>
                                </div>

                                {courseSlug ? (
                                    <Button asChild variant="outline">
                                        <Link href={`/courses/${courseSlug}`} prefetch>
                                            Buka Halaman Kelas
                                        </Link>
                                    </Button>
                                ) : null}
                            </div>
                            <Card className="border border-slate-200 bg-slate-50/60">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base font-semibold text-slate-900">
                                        Timeline Transaksi
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    {timelineItems.map((item, index) => (
                                        <div key={item.title} className="relative pl-6 text-sm">
                                            {index !== timelineItems.length - 1 ? (
                                                <span className="absolute left-1 top-5 h-full w-px bg-slate-200" />
                                            ) : null}
                                            <span className="absolute left-0 top-2 h-2.5 w-2.5 rounded-full bg-[#8EBE2C]" />
                                            <div className="font-semibold text-slate-900">{item.title}</div>
                                            <div className="text-xs text-muted-foreground">{item.timestamp}</div>
                                            <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            <Card className="border border-slate-200 bg-white">
                                <CardContent className="space-y-3 p-4 text-sm text-slate-600">
                                    <p className="font-semibold text-slate-900">Butuh bantuan?</p>
                                    <p>
                                        Hubungi tim dukungan kami melalui{' '}
                                        <Link
                                            href="/contact-us"
                                            className="font-semibold text-[#8EBE2C] hover:underline"
                                        >
                                            halaman kontak
                                        </Link>{' '}
                                        atau WhatsApp yang tertera pada detail pembayaran.
                                    </p>
                                </CardContent>
                            </Card>
                        </aside>
                    </div>
                </Card>

            </div>
        </AppLayout>
    );
}

function InfoRow({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: ReactNode;
    icon?: LucideIcon;
}) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-sm">
            {Icon ? (
                <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200">
                    <Icon className="h-4 w-4" />
                </span>
            ) : null}
            <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
                <span className="text-sm font-semibold text-slate-900">{value}</span>
            </div>
        </div>
    );
}
