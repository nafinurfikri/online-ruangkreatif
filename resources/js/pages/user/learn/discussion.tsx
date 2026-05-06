import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Head, Link, useForm } from '@inertiajs/react';
import userRoutes from '@/routes/user';
import { toast } from 'sonner';
import {
    ArrowLeft,
    MessageCircle,
    Send,
    ImagePlus,
    X,
    CheckCircle2,
    User as UserIcon,
    ChevronRight,
    Reply,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface User {
    id: number;
    name: string;
    avatar: string | null;
}

interface DiscussionReply {
    id: number;
    content: string;
    image: string | null;
    createdAt: string;
    user: User;
    replies?: DiscussionReply[];
}

interface Discussion {
    id: number;
    title: string;
    content: string;
    image: string | null;
    isResolved: boolean;
    createdAt: string;
    user: User;
    repliesCount: number;
    replies: DiscussionReply[];
}

interface Course {
    id: number;
    title: string;
    slug: string;
}

interface DiscussionPageProps {
    course: Course;
    discussions: Discussion[];
    auth: {
        user: {
            id: number;
            name: string;
            avatar?: string | null;
        };
    };
}

// ── Avatar helper ──────────────────────────────────────────────────────────
function Avatar({ user, size = 'md' }: { user: User; size?: 'sm' | 'md' | 'lg' }) {
    const sizeMap = { sm: 'h-7 w-7', md: 'h-10 w-10', lg: 'h-12 w-12' };
    const iconMap = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' };
    return (
        <div className={cn('flex items-center justify-center rounded-full bg-primary/10 shrink-0', sizeMap[size])}>
            {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="h-full w-full rounded-full object-cover" />
            ) : (
                <UserIcon className={cn('text-primary', iconMap[size])} />
            )}
        </div>
    );
}

// ── Reply bubble (recursive) ───────────────────────────────────────────────
function ReplyBubble({ reply, depth = 0 }: { reply: DiscussionReply; depth?: number }) {
    return (
        <div className={cn('flex gap-3', depth > 0 && 'ml-8 border-l-2 border-slate-100 pl-4')}>
            <Avatar user={reply.user} size="sm" />
            <div className="flex-1 min-w-0">
                <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-slate-800">{reply.user.name}</span>
                        <span className="text-xs text-slate-400">{reply.createdAt}</span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{reply.content}</p>
                    {reply.image && (
                        <img
                            src={reply.image}
                            alt="Lampiran"
                            className="mt-2 max-h-40 w-auto rounded-lg border object-cover"
                        />
                    )}
                </div>
                {reply.replies && reply.replies.length > 0 && (
                    <div className="mt-2 space-y-2">
                        {reply.replies.map((sub) => (
                            <ReplyBubble key={sub.id} reply={sub} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Discussion Detail Modal ────────────────────────────────────────────────
function DiscussionModal({
    discussion,
    course,
    currentUser,
    onClose,
    onReplyAdded,
}: {
    discussion: Discussion;
    course: Course;
    currentUser: { id: number; name: string; avatar?: string | null };
    onClose: () => void;
    onReplyAdded?: (newReply: DiscussionReply) => void;
}) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [replyImage, setReplyImage] = useState<File | null>(null);
    const [replyImagePreview, setReplyImagePreview] = useState<string | null>(null);
    const [localDiscussion, setLocalDiscussion] = useState(discussion);

    // ✅ FIX 1: destructure `errors` — it was missing, causing a runtime crash
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        content: '',
        image: null as File | null,
    });

    // Trap scroll
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handler);
        return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', handler); };
    }, [onClose]);

    // // Close on Escape
    // useEffect(() => {
    //     const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    //     window.addEventListener('keydown', handler);
    //     return () => window.removeEventListener('keydown', handler);
    // }, [onClose]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setReplyImage(file);
        setData('image', file);
        const reader = new FileReader();
        reader.onloadend = () => setReplyImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setReplyImage(null);
        setReplyImagePreview(null);
        setData('image', null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // Route from web.php: POST dashboard/learn/{slug}/discussion/{discussion}/reply
    const handleReplySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        clearErrors();
        // Optimistic update (show reply immediately)
        const optimisticReply: DiscussionReply = {
            id: Date.now(), // Temporary ID
            content: data.content,
            image: replyImagePreview || null,
            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
            user: { id: currentUser.id, name: currentUser.name, avatar: currentUser.avatar ?? null },
            replies: [],
        };

        // Add to local state immediately
        setLocalDiscussion(prev => ({
            ...prev,
            replies: [...(prev.replies || []), optimisticReply],
            repliesCount: (prev.repliesCount || 0) + 1,
        }));
        post(`/dashboard/learn/${course.slug}/discussion/${discussion.id}/reply`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Balasan berhasil dikirim!');
                reset();
                removeImage();
                if (onReplyAdded) {
                    onReplyAdded(optimisticReply);
                }
            },
            onError: () => {
                toast.error('Gagal mengirim balasan. Silakan coba lagi.');
                setLocalDiscussion(discussion);
            },
        });
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal panel */}
            <div
                role="dialog"
                aria-modal="true"
                aria-label={discussion.title}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
                <div
                    className="relative flex w-full max-w-2xl flex-col rounded-sm bg-white shadow-2xl"
                    style={{ maxHeight: 'calc(100vh - 2rem)' }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* ── Modal Header ── */}
                    <div className="flex items-start justify-between gap-4 border-b px-6 py-4 shrink-0">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-lg font-bold text-slate-900 leading-tight">
                                    {discussion.title}
                                </h2>
                                {discussion.isResolved && (
                                    <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 shrink-0">
                                        <CheckCircle2 className="mr-1 h-3 w-3" />
                                        Terjawab
                                    </Badge>
                                )}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                                <Avatar user={discussion.user} size="sm" />
                                <span className="text-sm font-medium text-slate-700">{discussion.user.name}</span>
                                <span className="text-xs text-slate-400">{discussion.createdAt}</span>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            aria-label="Tutup"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* ── Scrollable body ── */}
                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                        {/* Original post content */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                            <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">
                                {discussion.content}
                            </p>
                            {discussion.image && (
                                <img
                                    src={discussion.image}
                                    alt="Lampiran diskusi"
                                    className="mt-4 max-h-64 w-auto rounded-xl border object-cover"
                                />
                            )}
                        </div>

                        {/* Replies */}
                        {discussion.replies && discussion.replies.length > 0 ? (
                            <div>
                                <div className="flex items-center gap-2 mb-3">
                                    <MessageCircle className="h-4 w-4 text-slate-400" />
                                    <span className="text-sm font-semibold text-slate-600">
                                        {localDiscussion.repliesCount} Balasan
                                    </span>
                                </div>
                                <div className="space-y-3">
                                    {[...localDiscussion.replies].sort((a, b) => 
                                        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                                    ).map((reply) => (
                                        <ReplyBubble key={reply.id} reply={reply} />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6 text-slate-400">
                                <Reply className="mx-auto h-8 w-8 mb-2 opacity-40" />
                                <p className="text-sm">Belum ada balasan. Jadilah yang pertama membalas!</p>
                            </div>
                        )}
                    </div>

                    {/* ── Reply form ── */}
                    <div className="shrink-0 border-t rounded-sm bg-slate-50/80 px-6 py-4">
                        <form onSubmit={handleReplySubmit} className="space-y-3" noValidate>
                            <Textarea
                                placeholder="Tulis balasan kamu..."
                                rows={3}
                                value={data.content}
                                onChange={(e) => setData('content', e.target.value)}
                                className={cn('resize-none bg-white', errors.content && 'border-red-500')}
                            />
                            {errors.content && (
                                <p className="text-sm text-red-500">{errors.content}</p>
                            )}

                            {/* Image preview */}
                            {replyImagePreview && (
                                <div className="relative inline-block">
                                    <img
                                        src={replyImagePreview}
                                        alt="Preview"
                                        className="h-20 w-auto rounded-lg border object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={removeImage}
                                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageSelect}
                                        className="hidden"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <ImagePlus className="mr-2 h-4 w-4" />
                                        {replyImage ? replyImage.name.slice(0, 16) + '…' : 'Lampirkan Gambar'}
                                    </Button>
                                </div>

                                <Button type="submit" disabled={processing || !data.content.trim()} size="sm">
                                    <Send className="mr-2 h-4 w-4" />
                                    Kirim Balasan
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function DiscussionPage({ course, discussions, auth }: DiscussionPageProps) {
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [activeDiscussion, setActiveDiscussion] = useState<Discussion | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        title: '',
        content: '',
        image: null as File | null,
    });

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedImage(file);
        setData('image', file);
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };

    const removeImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        setData('image', null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/dashboard/learn/${course.slug}/discussion`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Diskusi berhasil dibuat!');
                reset();
                removeImage();
            },
            onError: () => toast.error('Gagal membuat diskusi. Silakan coba lagi.'),
        });
    };

    return (
        <>
            <Head title={`Diskusi - ${course.title}`} />

            {/* ── Discussion Detail Modal ── */}
            {/* {activeDiscussion && (
                <DiscussionModal
                    discussion={activeDiscussion}
                    course={course}
                    onClose={() => setActiveDiscussion(null)}
                />
            )} */}
            {activeDiscussion && (
                <DiscussionModal
                    discussion={activeDiscussion}
                    course={course}
                    currentUser={auth.user}
                    onClose={() => setActiveDiscussion(null)}
                    onReplyAdded={(newReply) => {
                        // Update the discussion in parent state
                        setActiveDiscussion(prev => ({
                            ...prev!,
                            replies: [...(prev!.replies || []), newReply],
                            repliesCount: (prev!.repliesCount || 0) + 1,
                        }));
                    }}
                />
            )}

            <div className="min-h-screen bg-slate-50">
                {/* Header */}
                <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur">
                    <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-3 lg:px-6 lg:py-4">
                        <div className="flex min-w-0 flex-1 items-center gap-2 lg:gap-4">
                            <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="shrink-0 text-slate-600 hover:text-slate-900"
                            >
                                <Link href={userRoutes.learn.course.url(course.slug)}>
                                    <ArrowLeft className="h-4 w-4 lg:mr-2" />
                                    <span className="hidden lg:inline">Kembali ke Kelas</span>
                                </Link>
                            </Button>

                            <Separator orientation="vertical" className="h-6 shrink-0" />

                            <div className="min-w-0">
                                <h1 className="truncate text-sm font-semibold leading-tight text-slate-900 lg:text-base">
                                    Diskusi - {course.title}
                                </h1>
                                <p className="hidden text-xs text-slate-500 sm:block">
                                    Tanyakan sesuatu atau mulai diskusi dengan mentor dan peserta lain.
                                </p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="container mx-auto px-4 py-6 lg:px-6 lg:py-8">
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,3fr)]">
                        {/* Create Discussion Form */}
                        <section className="space-y-4">
                            <Card className="border border-slate-200/80 shadow-sm">
                                <CardHeader className="border-b bg-slate-50/70">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#7EAD1F]">
                                            <MessageCircle className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h2 className="text-base font-semibold text-slate-900 lg:text-lg">
                                                Buat Diskusi Baru
                                            </h2>
                                            <p className="text-xs text-muted-foreground lg:text-sm">
                                                Ajukan pertanyaan, mulai topik baru, atau minta klarifikasi materi.
                                            </p>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="title">Judul Diskusi</Label>
                                            <Input
                                                id="title"
                                                placeholder="Tulis judul diskusi..."
                                                value={data.title}
                                                onChange={(e) => setData('title', e.target.value)}
                                                className={cn(errors.title && 'border-red-500')}
                                            />
                                            {errors.title && (
                                                <p className="text-sm text-red-500">{errors.title}</p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="content">Pesan</Label>
                                            <Textarea
                                                id="content"
                                                placeholder="Tulis pertanyaan atau diskusi..."
                                                rows={5}
                                                value={data.content}
                                                onChange={(e) => setData('content', e.target.value)}
                                                className={cn(errors.content && 'border-red-500')}
                                            />
                                            {errors.content && (
                                                <p className="text-sm text-red-500">{errors.content}</p>
                                            )}
                                        </div>

                                        {/* Image Upload */}
                                        <div className="space-y-2">
                                            <Label>Gambar (Opsional)</Label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleImageSelect}
                                                    className="hidden"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => fileInputRef.current?.click()}
                                                >
                                                    <ImagePlus className="mr-2 h-4 w-4" />
                                                    Pilih Gambar
                                                </Button>
                                                {selectedImage && (
                                                    <span className="text-sm text-muted-foreground">
                                                        {selectedImage.name}
                                                    </span>
                                                )}
                                            </div>
                                            {errors.image && (
                                                <p className="text-sm text-red-500">{errors.image}</p>
                                            )}

                                            {imagePreview && (
                                                <div className="relative inline-block">
                                                    <img
                                                        src={imagePreview}
                                                        alt="Preview"
                                                        className="h-32 w-auto rounded-lg border object-cover"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="icon"
                                                        className="absolute -right-2 -top-2 h-6 w-6 rounded-full"
                                                        onClick={removeImage}
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex justify-end">
                                            <Button type="submit" disabled={processing}>
                                                <Send className="mr-2 h-4 w-4" />
                                                Kirim Diskusi
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </section>

                        {/* Discussions List */}
                        <section className="space-y-4">
                            <div>
                                <h2 className="text-base font-semibold text-slate-900 lg:text-lg">
                                    Semua Diskusi ({discussions.length})
                                </h2>
                                <p className="text-xs text-muted-foreground lg:text-sm">
                                    Lihat dan ikuti diskusi yang sudah ada.
                                </p>
                            </div>

                            {discussions.length === 0 ? (
                                <Card>
                                    <CardContent className="py-12 text-center">
                                        <MessageCircle className="mx-auto h-12 w-12 text-slate-300" />
                                        <p className="mt-4 text-sm text-muted-foreground">
                                            Belum ada diskusi. Jadilah yang pertama memulai diskusi!
                                        </p>
                                    </CardContent>
                                </Card>
                            ) : (
                                discussions.map((discussion) => (
                                    <Card
                                        key={discussion.id}
                                        className="transition-shadow hover:shadow-md"
                                    >
                                        <CardContent className="p-6">
                                            <div className="space-y-4">
                                                {/* User Info */}
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar user={discussion.user} size="md" />
                                                        <div>
                                                            <p className="font-medium text-slate-900">
                                                                {discussion.user.name}
                                                            </p>
                                                            <p className="text-sm text-muted-foreground">
                                                                {discussion.createdAt}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {discussion.isResolved && (
                                                        <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100">
                                                            <CheckCircle2 className="mr-1 h-3 w-3" />
                                                            Terjawab
                                                        </Badge>
                                                    )}
                                                </div>

                                                {/* Title */}
                                                <h3 className="text-lg font-semibold text-slate-900">
                                                    {discussion.title}
                                                </h3>

                                                {/* Content */}
                                                <p className="whitespace-pre-wrap text-slate-700 line-clamp-3">
                                                    {discussion.content}
                                                </p>

                                                {/* Image thumbnail */}
                                                {discussion.image && (
                                                    <img
                                                        src={discussion.image}
                                                        alt="Lampiran diskusi"
                                                        className="max-h-40 w-auto rounded-lg border object-cover"
                                                    />
                                                )}

                                                {/* Footer */}
                                                <div className="flex items-center justify-between border-t pt-4">
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                        <MessageCircle className="h-4 w-4" />
                                                        <span>{discussion.repliesCount} balasan</span>
                                                    </div>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setActiveDiscussion(discussion)}
                                                        className="flex items-center gap-1"
                                                    >
                                                        Lihat Diskusi
                                                        <ChevronRight className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}