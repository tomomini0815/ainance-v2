import React, { useEffect, useState } from 'react';
import { Bell, KeyRound, Loader2, LogIn, Save, Shield, Trash2, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { accountService, LoginHistoryEntry } from '../services/accountService';
import {
    getNotificationPreferences,
    NotificationPreferences,
    requestBrowserNotificationPermission,
    sendBrowserNotifications,
} from '../services/notificationService';

type Section = 'profile' | 'security' | 'notifications' | 'danger';

const AccountSettings: React.FC = () => {
    const navigate = useNavigate();
    const { user, signOut } = useAuth();
    const metadata = user?.user_metadata ?? {};
    const [section, setSection] = useState<Section>('profile');
    const [saving, setSaving] = useState(false);
    const [profile, setProfile] = useState({
        name: metadata.name ?? '',
        avatarUrl: metadata.avatar_url ?? '',
        businessName: metadata.business_name ?? '',
        address: metadata.address ?? '',
        industry: metadata.industry ?? '',
        employeeScale: metadata.employee_scale ?? '',
    });
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [notifications, setNotifications] = useState<NotificationPreferences>(
        getNotificationPreferences(metadata),
    );
    const [history, setHistory] = useState<LoginHistoryEntry[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [deleteText, setDeleteText] = useState('');

    useEffect(() => {
        if (section !== 'security') return;
        setHistoryLoading(true);
        accountService.getLoginHistory()
            .then(setHistory)
            .catch(() => toast.error('ログイン履歴を取得できませんでした'))
            .finally(() => setHistoryLoading(false));
    }, [section]);

    const runSaving = async (action: () => Promise<void>, message: string) => {
        setSaving(true);
        try {
            await action();
            toast.success(message);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : '更新に失敗しました');
        } finally {
            setSaving(false);
        }
    };

    const saveProfile = () => runSaving(
        () => accountService.updateMetadata({
            name: profile.name,
            avatar_url: profile.avatarUrl,
            business_name: profile.businessName,
            address: profile.address,
            industry: profile.industry,
            employee_scale: profile.employeeScale,
        }),
        'プロフィールを更新しました',
    );

    const changeEmail = () => runSaving(async () => {
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) throw new Error('新しいメールアドレスを入力してください');
        if (normalizedEmail === user?.email?.toLowerCase()) {
            throw new Error('現在とは異なるメールアドレスを入力してください');
        }

        try {
            await accountService.updateEmail(normalizedEmail);
            setEmail('');
        } catch (error) {
            const message = error instanceof Error ? error.message.toLowerCase() : '';
            if (message.includes('rate limit') || message.includes('too many')) {
                throw new Error('送信回数の上限に達しました。しばらく時間を空けてからお試しください');
            }
            if (message.includes('reauthentication') || message.includes('recent')) {
                throw new Error('安全のため再ログイン後にもう一度お試しください');
            }
            if (message.includes('already registered') || message.includes('already been registered')) {
                throw new Error('このメールアドレスは既に使用されています');
            }
            throw error;
        }
    }, '新しいメールアドレスへ確認メールを送信しました');

    const changePassword = () => runSaving(async () => {
        if (password.length < 8) throw new Error('パスワードは8文字以上で入力してください');
        if (password !== passwordConfirm) throw new Error('確認用パスワードが一致しません');
        await accountService.updatePassword(password);
        setPassword('');
        setPasswordConfirm('');
    }, 'パスワードを変更しました');

    const saveNotifications = () => runSaving(async () => {
        const nextNotifications = { ...notifications, email: false };
        const wasPushEnabled = getNotificationPreferences(metadata).push;

        if (nextNotifications.push) {
            const permission = await requestBrowserNotificationPermission();
            if (permission === 'unsupported') {
                throw new Error('このブラウザはプッシュ通知に対応していません');
            }
            if (permission !== 'granted') {
                throw new Error('ブラウザの通知が許可されていません。ブラウザのサイト設定から通知を許可してください');
            }
        }

        await accountService.updateMetadata({ notifications: nextNotifications });
        setNotifications(nextNotifications);
        window.dispatchEvent(new CustomEvent('notificationPreferencesChanged', {
            detail: nextNotifications,
        }));
        if (nextNotifications.push && !wasPushEnabled && user?.id) {
            sendBrowserNotifications(user.id, [{
                id: 'push-enabled',
                title: 'Ainanceの通知',
                message: 'プッシュ通知を有効にしました',
                link: '/account-settings',
            }]);
        }
    }, '通知設定を更新しました');

    const deleteAccount = () => runSaving(async () => {
        if (deleteText !== '退会する') throw new Error('確認欄に「退会する」と入力してください');
        await accountService.deleteAccount();
        await signOut();
        navigate('/');
    }, 'アカウントを削除しました');

    const tabs = [
        { id: 'profile' as const, label: 'プロフィール', icon: UserRound },
        { id: 'security' as const, label: 'セキュリティ', icon: Shield },
        { id: 'notifications' as const, label: '通知', icon: Bell },
        { id: 'danger' as const, label: '退会', icon: Trash2 },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text-main">アカウント設定</h1>
                <p className="mt-1 text-sm text-text-muted">プロフィール、ログイン情報、通知を管理します。</p>
            </div>

            <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setSection(tab.id)}
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                            section === tab.id ? 'bg-primary text-white' : 'bg-surface text-text-muted hover:text-text-main'
                        }`}
                    >
                        <tab.icon className="h-4 w-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {section === 'profile' && (
                <div className="grid gap-6 lg:grid-cols-2">
                    <SettingsCard title="プロフィール情報">
                        <Field label="表示名" value={profile.name} onChange={(name) => setProfile({ ...profile, name })} />
                        <Field label="プロフィール画像URL" value={profile.avatarUrl} onChange={(avatarUrl) => setProfile({ ...profile, avatarUrl })} />
                        <Field label="事業所名" value={profile.businessName} onChange={(businessName) => setProfile({ ...profile, businessName })} />
                        <Field label="住所" value={profile.address} onChange={(address) => setProfile({ ...profile, address })} />
                        <Field label="業種" value={profile.industry} onChange={(industry) => setProfile({ ...profile, industry })} />
                        <Field label="従業員規模" value={profile.employeeScale} onChange={(employeeScale) => setProfile({ ...profile, employeeScale })} />
                        <ActionButton saving={saving} onClick={saveProfile} label="プロフィールを保存" />
                    </SettingsCard>
                    <SettingsCard title="メールアドレス">
                        <Field label="現在のメールアドレス" value={user?.email ?? ''} disabled />
                        <Field label="新しいメールアドレス" type="email" value={email} onChange={setEmail} />
                        {user?.new_email && (
                            <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-300">
                                {user.new_email} の確認待ちです。届いたメールのリンクを開いてください。
                            </p>
                        )}
                        <p className="text-xs text-text-muted">
                            新しいメールアドレスへ確認メールを送信します。設定によっては現在のメールアドレスにも確認メールが届きます。
                        </p>
                        <ActionButton saving={saving} onClick={changeEmail} label="確認メールを送信" />
                    </SettingsCard>
                </div>
            )}

            {section === 'security' && (
                <div className="grid gap-6 lg:grid-cols-2">
                    <SettingsCard title="パスワード変更" icon={KeyRound}>
                        <Field label="新しいパスワード" type="password" value={password} onChange={setPassword} />
                        <Field label="新しいパスワード（確認）" type="password" value={passwordConfirm} onChange={setPasswordConfirm} />
                        <ActionButton saving={saving} onClick={changePassword} label="パスワードを変更" />
                    </SettingsCard>
                    <SettingsCard title="ログイン履歴" icon={LogIn}>
                        {historyLoading ? (
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        ) : history.length === 0 ? (
                            <p className="text-sm text-text-muted">記録されたログイン履歴はありません。</p>
                        ) : (
                            <div className="divide-y divide-border">
                                {history.map((entry) => (
                                    <div key={entry.id} className="py-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-sm font-medium text-text-main">
                                                {entry.device_type === 'mobile' ? 'スマートフォン' : entry.device_type === 'tablet' ? 'タブレット' : 'パソコン'}
                                            </span>
                                            <span className="text-xs text-text-muted">
                                                {new Date(entry.signed_in_at).toLocaleString('ja-JP')}
                                            </span>
                                        </div>
                                        <p className="mt-1 truncate text-xs text-text-muted">{entry.user_agent}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </SettingsCard>
                </div>
            )}

            {section === 'notifications' && (
                <SettingsCard title="通知設定" icon={Bell}>
                    <Toggle
                        label="メール通知"
                        description="メール配信基盤の準備後に利用できます"
                        badge="今後実装予定"
                        checked={false}
                        disabled
                        onChange={() => undefined}
                    />
                    <Toggle
                        label="プッシュ通知"
                        description="アプリを開いている間、ブラウザへ通知します"
                        checked={notifications.push}
                        onChange={(push) => setNotifications({ ...notifications, push })}
                    />
                    <Toggle
                        label="取引処理の通知"
                        description="未処理レシートと承認待ち取引を通知します"
                        checked={notifications.transaction}
                        onChange={(transaction) => setNotifications({ ...notifications, transaction })}
                    />
                    <Toggle
                        label="申告期限の通知"
                        description="確定申告期限の60日前から通知します"
                        checked={notifications.taxDeadline}
                        onChange={(taxDeadline) => setNotifications({ ...notifications, taxDeadline })}
                    />
                    <ActionButton saving={saving} onClick={saveNotifications} label="通知設定を保存" />
                </SettingsCard>
            )}

            {section === 'danger' && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
                    <h2 className="text-lg font-bold text-red-400">アカウントを削除</h2>
                    <p className="mt-2 text-sm text-text-muted">関連データを含めて削除され、元に戻せません。</p>
                    <div className="mt-5 max-w-md">
                        <Field label="確認のため「退会する」と入力" value={deleteText} onChange={setDeleteText} />
                        <button
                            onClick={deleteAccount}
                            disabled={saving || deleteText !== '退会する'}
                            className="mt-4 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            完全に削除する
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const SettingsCard = ({ title, icon: Icon, children }: { title: string; icon?: React.ElementType; children: React.ReactNode }) => (
    <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-text-main">
            {Icon && <Icon className="h-5 w-5 text-primary" />}
            {title}
        </h2>
        <div className="space-y-4">{children}</div>
    </section>
);

const Field = ({ label, value, onChange, type = 'text', disabled = false }: {
    label: string;
    value: string;
    onChange?: (value: string) => void;
    type?: string;
    disabled?: boolean;
}) => (
    <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-text-main">{label}</span>
        <input
            type={type}
            value={value}
            disabled={disabled}
            onChange={(event) => onChange?.(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-text-main outline-none focus:border-primary disabled:opacity-60"
        />
    </label>
);

const Toggle = ({ label, description, badge, checked, disabled = false, onChange }: {
    label: string;
    description?: string;
    badge?: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}) => (
    <label className={`flex items-center justify-between gap-4 rounded-lg border border-border p-4 ${disabled ? 'opacity-60' : ''}`}>
        <span>
            <span className="flex items-center gap-2 text-sm font-medium text-text-main">
                {label}
                {badge && <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-xs text-amber-300">{badge}</span>}
            </span>
            {description && <span className="mt-1 block text-xs text-text-muted">{description}</span>}
        </span>
        <input
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
            className="h-5 w-5 accent-primary disabled:cursor-not-allowed"
        />
    </label>
);

const ActionButton = ({ saving, onClick, label }: { saving: boolean; onClick: () => void; label: string }) => (
    <button
        onClick={onClick}
        disabled={saving}
        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
    >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {label}
    </button>
);

export default AccountSettings;
