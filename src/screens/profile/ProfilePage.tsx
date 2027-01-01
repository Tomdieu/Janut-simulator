'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Check,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  UserRound,
  Workflow,
} from 'lucide-react';
import { toast } from 'sonner';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { useAuthStore, type User } from '../../store/useAuthStore';
import { apiFetch } from '../../lib/apiClient';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import {
  DEFAULT_PROFILE_AVATAR_COLOR,
  PROFILE_AVATAR_COLORS,
  PROFILE_NAME_MAX_LENGTH,
} from '../../lib/profileOptions';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '../../components/ui/field';
import { Input } from '../../components/ui/input';
import { Skeleton } from '../../components/ui/skeleton';

interface ProfilePageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

interface ProfileStats {
  simulations: number;
  activeMcpTokens: number;
  activeOAuthConnections: number;
}

interface ProfileDetails extends User {
  hasPassword: boolean;
  providers: string[];
  stats: ProfileStats;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function providerLabel(provider: string): string {
  if (provider === 'email') return 'Email and password';
  if (provider === 'google') return 'Google';
  if (provider === 'github') return 'GitHub';
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
        {label}
      </span>
      <span className="font-mono text-sm font-medium">{value.toLocaleString()}</span>
    </div>
  );
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ onOpenAuthModal }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    currentUser,
    isAuthenticated,
    initializing,
    updateCurrentUser,
    logout,
  } = useAuthStore();

  const [nameDraft, setNameDraft] = useState('');
  const [avatarDraft, setAvatarDraft] = useState<string>(DEFAULT_PROFILE_AVATAR_COLOR);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    setNameDraft(currentUser.name);
    setAvatarDraft(currentUser.avatarColor || DEFAULT_PROFILE_AVATAR_COLOR);
  }, [currentUser?.id]);

  const detailsQuery = useQuery({
    queryKey: ['profile-details', currentUser?.id],
    enabled: Boolean(isAuthenticated && currentUser),
    queryFn: async () => {
      const result = await apiFetch<{ user: ProfileDetails }>('/api/profile?details=1', {
        cache: 'no-store',
      });
      return result.user;
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: { name: string; avatarColor: string }) =>
      apiFetch<{ user: User }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: async (result) => {
      updateCurrentUser(result.user);
      setNameDraft(result.user.name);
      setAvatarDraft(result.user.avatarColor);
      await queryClient.invalidateQueries({
        queryKey: ['profile-details', result.user.id],
      });
      toast.success('Profile updated.');
      if (isPostHogConfigured) posthog.capture('profile_updated');
    },
    onError: (mutationError) => {
      toast.error(
        mutationError instanceof Error ? mutationError.message : 'Could not update profile.'
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (input: { password: string }) =>
      apiFetch<{ success: boolean }>('/api/profile', {
        method: 'DELETE',
        body: JSON.stringify({
          confirm: 'DELETE',
          password: input.password,
        }),
      }),
    onSuccess: async () => {
      if (isPostHogConfigured) posthog.capture('account_deleted');
      toast.success('Your account has been deleted.');
      setDeleteOpen(false);
      await logout();
    },
    onError: (mutationError) => {
      toast.error(
        mutationError instanceof Error
          ? mutationError.message
          : 'Could not delete your account.'
      );
    },
  });

  const hasPassword =
    detailsQuery.data?.hasPassword ?? currentUser?.hasPassword ?? false;

  const trimmedName = nameDraft.trim();
  const hasChanges = Boolean(
    currentUser &&
      (trimmedName !== currentUser.name ||
        avatarDraft !== (currentUser.avatarColor || DEFAULT_PROFILE_AVATAR_COLOR))
  );

  const openDeleteDialog = () => {
    setDeleteConfirm('');
    setDeletePassword('');
    deleteMutation.reset();
    setDeleteOpen(true);
  };

  const closeDeleteDialog = () => {
    if (deleteMutation.isPending) return;
    setDeleteOpen(false);
    setDeleteConfirm('');
    setDeletePassword('');
    deleteMutation.reset();
  };

  const handleProfileSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedName) {
      toast.error('Enter a display name before saving.');
      return;
    }
    updateMutation.mutate({ name: trimmedName, avatarColor: avatarDraft });
  };

  const canConfirmDelete =
    deleteConfirm.trim() === 'DELETE' &&
    (!hasPassword || deletePassword.length > 0) &&
    !deleteMutation.isPending;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader active="profile" onOpenAuthModal={onOpenAuthModal} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {initializing ? (
          <div className="mx-auto flex max-w-4xl flex-col gap-5">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <div className="grid gap-5 lg:grid-cols-2">
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
            </div>
          </div>
        ) : !isAuthenticated || !currentUser ? (
          <Empty className="mx-auto min-h-[420px] max-w-2xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LockKeyhole />
              </EmptyMedia>
              <EmptyTitle>Sign in to view your profile</EmptyTitle>
              <EmptyDescription>
                Your profile shows the account details, connected sign-in methods, and data linked
                to your Janut account.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center">
              <Button variant="outline" onClick={() => onOpenAuthModal('signin')}>
                Sign in
              </Button>
              <Button onClick={() => onOpenAuthModal('signup')}>Create account</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="flex min-w-0 items-center gap-4">
                <span
                  className="flex size-16 shrink-0 items-center justify-center rounded-full border text-2xl font-semibold text-white"
                  style={{ backgroundColor: avatarDraft }}
                  aria-hidden="true"
                >
                  {(trimmedName || currentUser.name)[0]?.toUpperCase() || 'U'}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    <UserRound className="size-3.5" />
                    Account profile
                  </p>
                  <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                    {currentUser.name}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span className="truncate">{currentUser.email || 'No email added'}</span>
                    <Badge variant="secondary">{currentUser.role}</Badge>
                    {currentUser.isAdmin ? <Badge>Admin</Badge> : null}
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="self-start sm:self-auto"
                onClick={() => router.push('/dashboard')}
              >
                <Workflow data-icon="inline-start" />
                Dashboard
              </Button>
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              <div className="flex flex-col gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Profile details</CardTitle>
                    <CardDescription>
                      Information tied to your Janut account.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">Display name</dt>
                        <dd className="mt-1 text-sm font-medium break-words">{currentUser.name}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Email address</dt>
                        <dd className="mt-1 text-sm font-medium break-all">
                          {currentUser.email || '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Role</dt>
                        <dd className="mt-1 text-sm font-medium">{currentUser.role}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Account access</dt>
                        <dd className="mt-1 text-sm font-medium">
                          {currentUser.isAdmin ? 'Administrator' : 'Standard member'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Member since</dt>
                        <dd className="mt-1 text-sm font-medium">{formatDate(currentUser.createdAt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Sign-in methods</dt>
                        <dd className="mt-1 text-sm font-medium">
                          {detailsQuery.isPending ? (
                            <Skeleton className="h-5 w-28" />
                          ) : detailsQuery.isError ? (
                            'Unavailable'
                          ) : detailsQuery.data.providers.length > 0 ? (
                            detailsQuery.data.providers.map(providerLabel).join(', ')
                          ) : (
                            '—'
                          )}
                        </dd>
                      </div>
                    </dl>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Edit profile</CardTitle>
                    <CardDescription>
                      Update the name and avatar shown across Janut.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleProfileSubmit} className="flex flex-col gap-5">
                      <FieldGroup>
                        <Field>
                          <FieldLabel htmlFor="profile-name">Display name</FieldLabel>
                          <Input
                            id="profile-name"
                            value={nameDraft}
                            maxLength={PROFILE_NAME_MAX_LENGTH}
                            autoComplete="name"
                            onChange={(event) => setNameDraft(event.target.value)}
                          />
                          <FieldDescription>
                            Shown in the header, dashboard, and shared workspaces.
                          </FieldDescription>
                        </Field>
                        <Field>
                          <FieldLabel>Avatar color</FieldLabel>
                          <div
                            role="radiogroup"
                            aria-label="Avatar color"
                            className="flex flex-wrap gap-2.5"
                          >
                            {PROFILE_AVATAR_COLORS.map((color) => {
                              const selected = avatarDraft === color;
                              return (
                                <button
                                  key={color}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  aria-label={`Avatar color ${color}`}
                                  onClick={() => setAvatarDraft(color)}
                                  className={`flex size-8 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                                    selected
                                      ? 'scale-110 border-foreground'
                                      : 'border-transparent hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: color }}
                                >
                                  {selected ? (
                                    <Check className="size-4 text-white" aria-hidden="true" />
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </Field>
                      </FieldGroup>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button type="submit" disabled={updateMutation.isPending || !hasChanges}>
                          <Check data-icon="inline-start" />
                          {updateMutation.isPending ? 'Saving…' : 'Save changes'}
                        </Button>
                        {hasChanges ? (
                          <span className="text-xs text-muted-foreground">Unsaved changes</span>
                        ) : null}
                      </div>
                      {updateMutation.isError ? (
                        <Alert variant="destructive">
                          <AlertTitle>Profile could not be updated</AlertTitle>
                          <AlertDescription>
                            {updateMutation.error instanceof Error
                              ? updateMutation.error.message
                              : 'Try again in a moment.'}
                          </AlertDescription>
                        </Alert>
                      ) : null}
                    </form>
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-col gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Account activity</CardTitle>
                    <CardDescription>
                      Saved work and connected tools on your account.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {detailsQuery.isPending ? (
                      <div className="flex flex-col gap-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </div>
                    ) : detailsQuery.isError ? (
                      <Alert variant="destructive">
                        <AlertTitle>Account details could not be loaded</AlertTitle>
                        <AlertDescription>
                          {detailsQuery.error instanceof Error
                            ? detailsQuery.error.message
                            : 'Refresh the page to try again.'}
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <StatRow
                          icon={<Workflow />}
                          label="Saved flows"
                          value={detailsQuery.data.stats.simulations}
                        />
                        <StatRow
                          icon={<KeyRound />}
                          label="Active MCP tokens"
                          value={detailsQuery.data.stats.activeMcpTokens}
                        />
                        <StatRow
                          icon={<ShieldCheck />}
                          label="Connected apps"
                          value={detailsQuery.data.stats.activeOAuthConnections}
                        />
                      </div>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-between"
                      onClick={() => router.push('/dashboard')}
                    >
                      Manage flows and MCP access
                      <ArrowUpRight data-icon="inline-end" />
                    </Button>
                  </CardFooter>
                </Card>

                <Card className="border-destructive/30">
                  <CardHeader>
                    <CardTitle className="text-destructive">Delete account</CardTitle>
                    <CardDescription>
                      Permanently remove your profile and all associated data.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Deleting your account removes your profile, saved simulations, public share
                      links, MCP tokens, and connected apps. This action cannot be undone.
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Button variant="destructive" onClick={openDeleteDialog}>
                      <Trash2 data-icon="inline-start" />
                      Delete account
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
      <SiteFooter />

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (open) {
            setDeleteOpen(true);
          } else {
            closeDeleteDialog();
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your Janut profile, saved simulations, share links, MCP
              tokens, and connected apps. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-4">
            {deleteMutation.isError ? (
              <Alert variant="destructive">
                <AlertTitle>Account was not deleted</AlertTitle>
                <AlertDescription>
                  {deleteMutation.error instanceof Error
                    ? deleteMutation.error.message
                    : 'Try again in a moment.'}
                </AlertDescription>
              </Alert>
            ) : null}
            {hasPassword ? (
              <Field>
                <FieldLabel htmlFor="delete-account-password">Current password</FieldLabel>
                <Input
                  id="delete-account-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(event) => setDeletePassword(event.target.value)}
                />
                <FieldDescription>
                  Confirm with the password you use to sign in.
                </FieldDescription>
              </Field>
            ) : null}
            <Field>
              <FieldLabel htmlFor="delete-account-confirm">Type DELETE to confirm</FieldLabel>
              <Input
                id="delete-account-confirm"
                autoComplete="off"
                placeholder="DELETE"
                value={deleteConfirm}
                onChange={(event) => setDeleteConfirm(event.target.value)}
              />
            </Field>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending} onClick={closeDeleteDialog}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={!canConfirmDelete}
              onClick={(event) => {
                event.preventDefault();
                deleteMutation.mutate({ password: deletePassword });
              }}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
