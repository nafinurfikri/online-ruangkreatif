import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    Clock,
    GraduationCap,
    PlayCircle,
    TrendingUp,
    XCircle,
} from 'lucide-react';

interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    phone?: string;
}

interface Video {
    id: number;
    title: string;
    duration?: number;
}

interface Section {
    id: number;
    title: string;
    videos: Video[];
}

interface Quiz {
    id: number;
    title: string;
}

interface Enrollment {
    id: number;
    user: User;
    status: string;
    progress_percentage: number;
    videos_completed: number;
    quizzes_completed: number;
    enrolled_at: string;
    last_accessed_at?: string;
    completed_at?: string;
}

interface StudentShowProps {
    kelas: {
        id: number;
        title: string;
        slug: string;
        sections: Section[];
        quizzes: Quiz[];
    };
    enrollment: Enrollment;
}

export default function StudentShow({ kelas, enrollment }: StudentShowProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/mentor/dashboard' },
        { title: 'Kelas Saya', href: '/mentor/kelas' },
        { title: kelas.title, href: `/mentor/kelas/${kelas.id}` },
        { title: 'Siswa', href: `/mentor/kelas/${kelas.id}/students` },
        { title: enrollment.user.name, href: '#' },
    ];

    const formatDate = (date?: string) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const getProgressColor = (progress: number) => {
        if (progress >= 80) return 'bg-green-500';
        if (progress >= 50) return 'bg-blue-500';
        if (progress >= 20) return 'bg-yellow-500';
        return 'bg-gray-300';
    };

    const statusLabel = enrollment.completed_at
        ? 'Selesai'
        : enrollment.status === 'active'
        ? 'Aktif'
        : 'Tidak Aktif';

    const statusVariant: 'default' | 'secondary' | 'outline' = enrollment.completed_at
        ? 'default'
        : enrollment.status === 'active'
        ? 'secondary'
        : 'outline';

    const totalVideos = kelas.sections?.reduce((acc, s) => acc + (s.videos?.length ?? 0), 0) ?? 0;
    const totalQuizzes = kelas.quizzes?.length ?? 0;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Detail Siswa - ${enrollment.user.name}`} />
            <div className="flex flex-1 flex-col gap-6 p-6">

                {/* Header */}
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="sm" asChild>
                        <Link href={`/mentor/kelas/${kelas.id}/students`}>
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            Kembali
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Detail Siswa</h1>
                        <p className="text-sm text-muted-foreground">
                            Progress siswa di kelas {kelas.title}
                        </p>
                    </div>
                </div>

                {/* Student Profile Card */}
                <Card className="border-muted-foreground/20">
                    <CardContent className="pt-6">
                        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                            <div className="flex-shrink-0">
                                {enrollment.user.avatar ? (
                                    <img
                                        src={enrollment.user.avatar}
                                        alt={enrollment.user.name}
                                        className="h-20 w-20 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                                        <span className="text-2xl font-semibold">
                                            {enrollment.user.name.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 space-y-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h2 className="text-xl font-semibold">{enrollment.user.name}</h2>
                                    <Badge variant={statusVariant}>{statusLabel}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{enrollment.user.email}</p>
                                {enrollment.user.phone && (
                                    <p className="text-sm text-muted-foreground">{enrollment.user.phone}</p>
                                )}

                                <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
                                    <div>
                                        <span className="text-muted-foreground">Terdaftar: </span>
                                        <span className="font-medium">{formatDate(enrollment.enrolled_at)}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Terakhir Akses: </span>
                                        <span className="font-medium">{formatDate(enrollment.last_accessed_at)}</span>
                                    </div>
                                    {enrollment.completed_at && (
                                        <div>
                                            <span className="text-muted-foreground">Selesai: </span>
                                            <span className="font-medium">{formatDate(enrollment.completed_at)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Stats Cards */}
                <section className="grid gap-4 md:grid-cols-4">
                    {[
                        {
                            label: 'Total Progress',
                            value: `${enrollment.progress_percentage.toFixed(1)}%`,
                            icon: TrendingUp,
                            color: 'text-orange-600',
                            description: 'Keseluruhan materi',
                        },
                        {
                            label: 'Video Selesai',
                            value: `${enrollment.videos_completed} / ${totalVideos}`,
                            icon: PlayCircle,
                            color: 'text-blue-600',
                            description: 'Video ditonton',
                        },
                        {
                            label: 'Quiz Selesai',
                            value: `${enrollment.quizzes_completed} / ${totalQuizzes}`,
                            icon: BookOpen,
                            color: 'text-purple-600',
                            description: 'Quiz dikerjakan',
                        },
                        {
                            label: 'Status',
                            value: statusLabel,
                            icon: GraduationCap,
                            color: enrollment.completed_at ? 'text-green-600' : 'text-[#7EAD1F]',
                            description: 'Status keikutsertaan',
                        },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.label} className="border-muted-foreground/20">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        {item.label}
                                    </CardTitle>
                                    <Icon className={`h-4 w-4 ${item.color}`} />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-semibold">{item.value}</div>
                                    <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                                </CardContent>
                            </Card>
                        );
                    })}
                </section>

                {/* Overall Progress Bar */}
                <Card className="border-muted-foreground/20">
                    <CardHeader>
                        <CardTitle className="text-base">Progress Keseluruhan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Progres belajar</span>
                                <span className="font-semibold">{enrollment.progress_percentage.toFixed(1)}%</span>
                            </div>
                            <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className={`h-full ${getProgressColor(enrollment.progress_percentage)} transition-all`}
                                    style={{ width: `${enrollment.progress_percentage}%` }}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Video List from Sections */}
                    <Card className="border-muted-foreground/20">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <PlayCircle className="h-4 w-4 text-blue-600" />
                                Daftar Video ({totalVideos} video)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {totalVideos === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-6">
                                    Belum ada video di kelas ini.
                                </p>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Video Pembelajaran</TableHead>
                                                <TableHead className="text-center w-20">Durasi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {kelas.sections?.map((section) => (
                                                <>
                                                    <TableRow key={`section-${section.id}`} className="bg-muted/40">
                                                        <TableCell colSpan={2} className="font-semibold text-sm py-2">
                                                            {section.title}
                                                        </TableCell>
                                                    </TableRow>
                                                    {section.videos?.map((video) => (
                                                        <TableRow key={`video-${video.id}`}>
                                                            <TableCell className="text-sm pl-6">
                                                                {video.title}
                                                            </TableCell>
                                                            <TableCell className="text-center text-sm text-muted-foreground">
                                                                {video.duration ? (
                                                                    <span className="flex items-center justify-center gap-1">
                                                                        <Clock className="h-3 w-3" />
                                                                        {video.duration} min
                                                                    </span>
                                                                ) : '-'}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Quiz List */}
                    <Card className="border-muted-foreground/20">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <BookOpen className="h-4 w-4 text-purple-600" />
                                Daftar Quiz ({totalQuizzes} quiz)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {totalQuizzes === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-6">
                                    Belum ada quiz di kelas ini.
                                </p>
                            ) : (
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>#</TableHead>
                                                <TableHead className="text-center">Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {kelas.quizzes?.map((quiz, index) => {
                                                const done = index < enrollment.quizzes_completed;
                                                return (
                                                    <TableRow key={quiz.id}>
                                                        <TableCell className="text-sm text-muted-foreground w-8">
                                                            {index + 1}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {done ? (
                                                                <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                                                            ) : (
                                                                <XCircle className="h-4 w-4 text-gray-300 mx-auto" />
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}