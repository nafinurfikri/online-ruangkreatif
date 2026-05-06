import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    DollarSign,
    Edit,
    Eye,
    FileQuestion,
    MessageSquare,
    Star,
    Tag,
    TrendingUp,
    Users,
    Video,
} from 'lucide-react';

interface Category {
    id: number;
    name: string;
}

interface Type {
    id: number;
    name: string;
}

interface Level {
    id: number;
    name: string;
}

interface UserType {
    id: number;
    name: string;
    email: string;
}

interface Benefit {
    id: number;
    name: string;
}

interface VideoType {
    id: number;
    title: string;
    slug: string;
    video: string;
    embed_url?: string;
}

interface Section {
    id: number;
    title: string;
    videos: VideoType[];
}

interface QuizAnswer {
    id: number;
    answer: string;
    point: number;
}

interface Quiz {
    id: number;
    question: string;
    image: string | null;
    quiz_answers: QuizAnswer[];
}

interface Transaction {
    id: number;
    total: number;
    status: string;
    paid_at: string | null;
    user?: UserType;
}

interface Enrollment {
    id: number;
    user: UserType;
    created_at: string;
}

interface Discussion {
    id: number;
    title: string;
    user: UserType;
    created_at: string;
    is_resolved: boolean;
}

interface Review {
    id: number;
    rating: number;
    review: string | null;
    user: UserType;
    created_at: string;
}

interface Kelas {
    id: number;
    title: string;
    slug: string;
    price: number;
    discount: number;
    status: string;
    views: number;
    desc: string | null;
    body: string | null;
    image: string | null;
    category: Category;
    type: Type;
    level: Level;
    user: UserType;
    sections: Section[];
    quizzes: Quiz[];
    benefits: Benefit[];
    transactions?: Transaction[];
    enrollments?: Enrollment[];
    discussions?: Discussion[];
    reviews?: Review[];
    created_at: string;
}

interface Stats {
    total_students: number;
    total_sales: number;
    total_revenue: number;
    total_discussions: number;
    total_reviews: number;
    average_rating: number;
    total_videos: number;
    total_quizzes: number;
}

interface Props {
    kelas: Kelas;
    stats: Stats;
    canManage?: boolean;
    basePath?: string;
}

const resolveImageUrl = (path: string | null | undefined) => {
    if (!path) return null;
    if (path.startsWith('http') || path.startsWith('blob:')) {
        return path;
    }

    if (path.startsWith('/')) {
        return path;
    }

    const normalized = path.replace(/^\/+/, '');

    if (normalized.startsWith('storage/')) {
        return `/${normalized}`;
    }

    if (normalized.startsWith('images/')) {
        return `/${normalized}`;
    }

    return `/storage/${normalized}`;
};

const STATUS_LABEL: Record<
    string,
    {
        label: string;
        variant: 'default' | 'secondary' | 'destructive' | 'outline';
    }
> = {
    draft: { label: 'Draft', variant: 'secondary' },
    pending: { label: 'Menunggu Persetujuan', variant: 'outline' },
    approved: { label: 'Disetujui', variant: 'default' },
    published: { label: 'Disetujui', variant: 'default' },
    rejected: { label: 'Ditolak', variant: 'destructive' },
};

const formatCurrency = (value: number | string | undefined) => {
    if (value === undefined || value === null) {
        return 'Rp 0';
    }

    const numeric =
        typeof value === 'string' ? Number.parseFloat(value) : value;
    return `Rp ${Number(numeric || 0).toLocaleString('id-ID')}`;
};

export default function Show({
    kelas,
    stats,
    canManage = false,
    basePath = '/mentor/kelas',
}: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Kelas Saya',
            href: basePath,
        },
        {
            title: kelas.title,
            href: `${basePath}/${kelas.id}`,
        },
    ];

    const getYoutubeEmbedUrl = (url: string) => {
        const patterns = [
            /youtube\.com\/watch\?v=([^&]+)/,
            /youtube\.com\/embed\/([^?]+)/,
            /youtu\.be\/([^?]+)/,
            /youtube\.com\/v\/([^?]+)/,
        ];

        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match) {
                return `https://www.youtube.com/embed/${match[1]}`;
            }
        }
        return url;
    };

    const statusMeta = STATUS_LABEL[kelas.status] ?? STATUS_LABEL.draft;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={kelas.title} />

            <div className="flex flex-1 flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div className="mb-2 flex items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {kelas.title}
                            </h1>
                            <Badge variant={statusMeta.variant}>
                                {statusMeta.label}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                                <Tag className="h-4 w-4" />
                                {kelas.category?.name ?? '-'}
                            </div>
                            <div className="flex items-center gap-1">
                                <TrendingUp className="h-4 w-4" />
                                {kelas.level?.name ?? '-'}
                            </div>
                            <div className="flex items-center gap-1">
                                <BookOpen className="h-4 w-4" />
                                {kelas.type?.name ?? '-'}
                            </div>
                            <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                {(kelas.views ?? 0).toLocaleString(
                                    'id-ID',
                                )}{' '}
                                views
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href={basePath}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Kembali
                            </Link>
                        </Button>
                        {canManage && (
                            <Button asChild>
                                <Link href={`${basePath}/${kelas.id}/edit`}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Kelas
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total Pendapatan
                            </CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatCurrency(stats.total_revenue)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {stats.total_sales} penjualan
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total Siswa
                            </CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.total_students}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Siswa terdaftar
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Diskusi
                            </CardTitle>
                            <MessageSquare className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.total_discussions}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Total diskusi
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Rating
                            </CardTitle>
                            <Star className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.average_rating.toFixed(1)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Dari {stats.total_reviews} review
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick Actions */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card className="cursor-pointer transition-colors hover:bg-accent/50">
                        <Link
                            href={`${basePath}/${kelas.id}/students`}
                            className="block"
                        >
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-base font-medium">
                                    Kelola Siswa
                                </CardTitle>
                                <Users className="h-5 w-5 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">
                                    Lihat dan kelola {stats.total_students}{' '}
                                    siswa terdaftar
                                </p>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="cursor-pointer transition-colors hover:bg-accent/50">
                        <Link
                            href={`${basePath}/${kelas.id}/discussions`}
                            className="block"
                        >
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-base font-medium">
                                    Diskusi & Q&A
                                </CardTitle>
                                <MessageSquare className="h-5 w-5 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">
                                    Lihat dan balas {stats.total_discussions}{' '}
                                    diskusi
                                </p>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="cursor-pointer transition-colors hover:bg-accent/50">
                        <Link
                            href={`${basePath}/${kelas.id}/reviews`}
                            className="block"
                        >
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-base font-medium">
                                    Reviews
                                </CardTitle>
                                <Star className="h-5 w-5 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">
                                    Kelola {stats.total_reviews} review dari
                                    siswa
                                </p>
                            </CardContent>
                        </Link>
                    </Card>
                </div>

                {/* Grid Layout */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left Column - Main Content */}
                    <div className="space-y-6 lg:col-span-2">
                        {/* Course Image */}
                        {kelas.image && (
                            <Card className="overflow-hidden">
                                <img
                                    src={resolveImageUrl(kelas.image) ?? ''}
                                    alt={kelas.title}
                                    className="h-80 w-full object-cover"
                                />
                            </Card>
                        )}

                        {/* Description */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Tentang Kelas</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {kelas.desc ? (
                                    <div>
                                        <h4 className="mb-2 font-semibold">
                                            Deskripsi Singkat
                                        </h4>
                                        <div
                                            className="prose prose-sm max-w-none text-sm text-muted-foreground"
                                            dangerouslySetInnerHTML={{
                                                __html: kelas.desc,
                                            }}
                                        />
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Belum ada deskripsi.
                                    </p>
                                )}

                                {kelas.body ? (
                                    <div>
                                        <h4 className="mb-2 font-semibold">
                                            Deskripsi Lengkap
                                        </h4>
                                        <div
                                            className="prose prose-sm max-w-none text-sm text-muted-foreground"
                                            dangerouslySetInnerHTML={{
                                                __html: kelas.body,
                                            }}
                                        />
                                    </div>
                                ) : null}

                                {kelas.benefits &&
                                    kelas.benefits.length > 0 && (
                                        <div>
                                            <h4 className="mb-2 font-semibold">
                                                Benefit Kelas
                                            </h4>
                                            <ul className="space-y-2">
                                                {kelas.benefits.map(
                                                    (benefit) => (
                                                        <li
                                                            key={benefit.id}
                                                            className="flex items-start gap-2 text-sm"
                                                        >
                                                            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                                                            <span>
                                                                {benefit.name}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </div>
                                    )}
                            </CardContent>
                        </Card>

                        {/* Sections & Videos */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Video className="h-5 w-5" />
                                        <CardTitle>
                                            Materi Pembelajaran
                                        </CardTitle>
                                    </div>
                                    <Badge variant="outline">
                                        {stats.total_videos} Video
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {(kelas.sections?.length ?? 0) === 0 ? (
                                    <p className="py-4 text-center text-sm text-muted-foreground">
                                        Belum ada bagian materi.
                                    </p>
                                ) : (
                                    <Accordion
                                        type="multiple"
                                        className="space-y-2"
                                    >
                                        {kelas.sections!.map(
                                            (section, index) => (
                                                <AccordionItem
                                                    key={section.id}
                                                    value={`section-${section.id}`}
                                                    className="rounded-lg border px-4"
                                                >
                                                    <AccordionTrigger className="hover:no-underline">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                                                {index + 1}
                                                            </div>
                                                            <div className="text-left">
                                                                <p className="font-medium">
                                                                    {
                                                                        section.title
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {
                                                                        section
                                                                            .videos
                                                                            .length
                                                                    }{' '}
                                                                    video
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </AccordionTrigger>
                                                    <AccordionContent className="space-y-3 pt-4">
                                                        {section.videos
                                                            .length === 0 ? (
                                                            <p className="py-4 text-center text-sm text-muted-foreground">
                                                                Belum ada video
                                                            </p>
                                                        ) : (
                                                            <div className="space-y-3">
                                                                {section.videos.map(
                                                                    (
                                                                        video,
                                                                        vIndex,
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                video.id
                                                                            }
                                                                            className="space-y-2 rounded-lg border bg-muted/30 p-3"
                                                                        >
                                                                            <div className="flex items-center gap-2">
                                                                                <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/20 text-xs font-semibold text-primary">
                                                                                    {vIndex +
                                                                                        1}
                                                                                </div>
                                                                                <h4 className="text-sm font-medium">
                                                                                    {
                                                                                        video.title
                                                                                    }
                                                                                </h4>
                                                                            </div>
                                                                            <div className="aspect-video overflow-hidden rounded-lg bg-black">
                                                                                <iframe
                                                                                    src={getYoutubeEmbedUrl(
                                                                                        video.video,
                                                                                    )}
                                                                                    title={
                                                                                        video.title
                                                                                    }
                                                                                    className="h-full w-full"
                                                                                    allowFullScreen
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                    </AccordionContent>
                                                </AccordionItem>
                                            ),
                                        )}
                                    </Accordion>
                                )}
                            </CardContent>
                        </Card>

                        {/* Quizzes */}
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <FileQuestion className="h-5 w-5" />
                                        <CardTitle>Kuis</CardTitle>
                                    </div>
                                    <Badge variant="outline">
                                        {stats.total_quizzes} Pertanyaan
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {(kelas.quizzes?.length ?? 0) === 0 ? (
                                    <p className="py-4 text-center text-sm text-muted-foreground">
                                        Belum ada kuis.
                                    </p>
                                ) : (
                                    (kelas.quizzes ?? []).map((quiz, index) => (
                                        <div
                                            key={quiz.id}
                                            className="space-y-3 rounded-lg border bg-muted/30 p-4"
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                                    {index + 1}
                                                </div>
                                                <div className="flex-1 space-y-3">
                                                    <p className="font-medium">
                                                        {quiz.question}
                                                    </p>

                                                    {quiz.image && (
                                                        <img
                                                            src={
                                                                resolveImageUrl(
                                                                    quiz.image,
                                                                ) ?? ''
                                                            }
                                                            alt="Quiz"
                                                            className="w-full max-w-md rounded-lg border"
                                                        />
                                                    )}

                                                    <div className="space-y-2">
                                                        <p className="text-xs font-medium text-muted-foreground uppercase">
                                                            Pilihan Jawaban:
                                                        </p>
                                                        {quiz.quiz_answers.map(
                                                            (
                                                                answer,
                                                                aIndex,
                                                            ) => (
                                                                <div
                                                                    key={
                                                                        answer.id
                                                                    }
                                                                    className={`rounded-lg border p-3 ${
                                                                        answer.point >
                                                                        0
                                                                            ? 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/20'
                                                                            : 'bg-muted/50'
                                                                    }`}
                                                                >
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-xs font-semibold text-muted-foreground">
                                                                                {String.fromCharCode(
                                                                                    65 +
                                                                                        aIndex,
                                                                                )}
                                                                                .
                                                                            </span>
                                                                            <p
                                                                                className={`text-sm ${
                                                                                    answer.point >
                                                                                    0
                                                                                        ? 'font-medium text-green-900 dark:text-green-100'
                                                                                        : 'text-foreground'
                                                                                }`}
                                                                            >
                                                                                {
                                                                                    answer.answer
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                        {answer.point >
                                                                            0 && (
                                                                            <Badge
                                                                                variant="outline"
                                                                                className="border-green-300 bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                                                                            >
                                                                                Benar
                                                                                (
                                                                                {
                                                                                    answer.point
                                                                                }{' '}
                                                                                poin)
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column - Sidebar */}
                    <div className="space-y-6">
                        {/* Price Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    Harga Kelas
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <p className="text-3xl font-bold text-primary">
                                        {formatCurrency(kelas.price)}
                                    </p>
                                    {Number(kelas.discount ?? 0) > 0 && (
                                        <div className="mt-2 flex items-center gap-2">
                                            <Badge variant="destructive">
                                                Diskon
                                            </Badge>
                                            <p className="text-sm font-medium text-green-600">
                                                -
                                                {formatCurrency(kelas.discount)}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Recent Students */}
                        {kelas.enrollments && kelas.enrollments.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">
                                        Siswa Terbaru
                                    </CardTitle>
                                    <CardDescription>
                                        {stats.total_students} siswa terdaftar
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {kelas.enrollments
                                        .slice(0, 5)
                                        .map((enrollment) => (
                                            <div
                                                key={enrollment.id}
                                                className="flex items-center gap-3"
                                            >
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                                                    {enrollment.user.name
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>
                                                <div className="flex-1 space-y-0.5">
                                                    <p className="text-sm font-medium">
                                                        {enrollment.user.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(
                                                            enrollment.created_at,
                                                        ).toLocaleDateString(
                                                            'id-ID',
                                                            {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                year: 'numeric',
                                                            },
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    {stats.total_students > 5 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            asChild
                                        >
                                            <Link
                                                href={`${basePath}/${kelas.id}/students`}
                                            >
                                                Lihat Semua Siswa
                                            </Link>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Discussions */}
                        {kelas.discussions && kelas.discussions.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">
                                        Diskusi Terbaru
                                    </CardTitle>
                                    <CardDescription>
                                        {stats.total_discussions} diskusi total
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {kelas.discussions
                                        .slice(0, 5)
                                        .map((discussion) => (
                                            <div
                                                key={discussion.id}
                                                className="rounded-lg border p-3 transition-colors hover:bg-accent/50"
                                            >
                                                <div className="mb-2 flex items-start justify-between gap-2">
                                                    <p className="line-clamp-2 text-sm font-medium">
                                                        {discussion.title}
                                                    </p>
                                                    {discussion.is_resolved && (
                                                        <Badge
                                                            variant="outline"
                                                            className="shrink-0 text-xs"
                                                        >
                                                            Resolved
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    oleh {discussion.user.name}
                                                </p>
                                            </div>
                                        ))}
                                    {stats.total_discussions > 5 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            asChild
                                        >
                                            <Link
                                                href={`${basePath}/${kelas.id}/discussions`}
                                            >
                                                Lihat Semua Diskusi
                                            </Link>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Reviews */}
                        {kelas.reviews && kelas.reviews.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">
                                        Review Terbaru
                                    </CardTitle>
                                    <CardDescription>
                                        Rating rata-rata:{' '}
                                        {stats.average_rating.toFixed(1)} dari{' '}
                                        {stats.total_reviews} review
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {kelas.reviews.slice(0, 5).map((review) => (
                                        <div
                                            key={review.id}
                                            className="rounded-lg border p-3"
                                        >
                                            <div className="mb-2 flex items-center gap-2">
                                                <div className="flex items-center gap-1">
                                                    {Array.from({
                                                        length: 5,
                                                    }).map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`h-3 w-3 ${
                                                                i <
                                                                review.rating
                                                                    ? 'fill-yellow-400 text-yellow-400'
                                                                    : 'text-muted-foreground'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                                <span className="text-xs text-muted-foreground">
                                                    oleh {review.user.name}
                                                </span>
                                            </div>
                                            {review.review && (
                                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                                    {review.review}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                    {stats.total_reviews > 5 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full"
                                            asChild
                                        >
                                            <Link
                                                href={`${basePath}/${kelas.id}/reviews`}
                                            >
                                                Lihat Semua Review
                                            </Link>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Transactions */}
                        {kelas.transactions &&
                            kelas.transactions.length > 0 && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">
                                            Transaksi Terbaru
                                        </CardTitle>
                                        <CardDescription>
                                            Total {stats.total_sales} penjualan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        {kelas.transactions.map(
                                            (transaction) => (
                                                <div
                                                    key={transaction.id}
                                                    className="rounded-lg border p-3"
                                                >
                                                    <div className="flex items-center justify-between text-sm">
                                                        <div className="flex flex-col">
                                                            <span className="font-medium">
                                                                {transaction
                                                                    .user
                                                                    ?.name ??
                                                                    'Pengguna'}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground">
                                                                {transaction.paid_at
                                                                    ? new Date(
                                                                          transaction.paid_at,
                                                                      ).toLocaleDateString(
                                                                          'id-ID',
                                                                          {
                                                                              day: 'numeric',
                                                                              month: 'short',
                                                                              year: 'numeric',
                                                                          },
                                                                      )
                                                                    : 'Pending'}
                                                            </span>
                                                        </div>
                                                        <span className="font-semibold text-green-600">
                                                            {formatCurrency(
                                                                transaction.total,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </CardContent>
                                </Card>
                            )}

                        {/* Info Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">
                                    Informasi Kelas
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Status
                                    </p>
                                    <Badge variant={statusMeta.variant}>
                                        {statusMeta.label}
                                    </Badge>
                                </div>
                                <Separator />
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Kategori
                                    </p>
                                    <p className="text-sm font-medium">
                                        {kelas.category?.name ?? '-'}
                                    </p>
                                </div>
                                <Separator />
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Level
                                    </p>
                                    <p className="text-sm font-medium">
                                        {kelas.level?.name ?? '-'}
                                    </p>
                                </div>
                                <Separator />
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Tipe
                                    </p>
                                    <p className="text-sm font-medium">
                                        {kelas.type?.name ?? '-'}
                                    </p>
                                </div>
                                <Separator />
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Total Materi
                                    </p>
                                    <div className="flex items-center gap-4 text-sm">
                                        <span className="font-medium">
                                            {stats.total_videos} Video
                                        </span>
                                        <span className="font-medium">
                                            {stats.total_quizzes} Kuis
                                        </span>
                                    </div>
                                </div>
                                <Separator />
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase">
                                        Dibuat
                                    </p>
                                    <p className="text-sm font-medium">
                                        {new Date(
                                            kelas.created_at,
                                        ).toLocaleDateString('id-ID', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
