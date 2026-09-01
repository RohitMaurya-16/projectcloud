'use client';

import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import { useAppSelector } from '@/lib/hooks';
import { RootState } from '@/lib/store';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  FaUser, FaEnvelope, FaUniversity, FaGraduationCap,
  FaIdCard, FaPhone, FaGlobe, FaSave, FaArrowLeft,
  FaCamera, FaShieldAlt,
} from 'react-icons/fa';
import { createClient } from '@/utils/supabase/client';
import Image from 'next/image';

interface ProfileData {
  full_name: string;
  bio: string;
  website: string;
  avatar_url: string;
  role: string;
  // from user_metadata (read-only display)
  email: string;
  aishe: string;
  phone: string;
  degree: string;
  username: string;
}

const EMPTY: ProfileData = {
  full_name: '', bio: '', website: '', avatar_url: '',
  role: 'student', email: '', aishe: '', phone: '', degree: '', username: '',
};

export default function AccountPage() {
  const router = useRouter();
  const { student, institute } = useAppSelector((s: RootState) => s.auth);
  const isLoggedIn = student.logged || institute.logged;

  const [profile, setProfile] = useState<ProfileData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');

  // Password change fields
  const [pwForm, setPwForm] = useState({ newPassword: '', confirm: '' });
  const [changingPw, setChangingPw] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoggedIn) router.replace('/auth/login');
  }, [isLoggedIn, router]);

  // Fetch profile from Supabase
  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, bio, website, avatar_url, role')
        .eq('id', user.id)
        .single();

      const meta = user.user_metadata || {};
      setProfile({
        full_name: prof?.full_name || meta.full_name || '',
        bio: prof?.bio || meta.bio || '',
        website: prof?.website || meta.website || '',
        avatar_url: prof?.avatar_url || meta.avatar_url || '',
        role: prof?.role || meta.role || 'student',
        email: user.email || '',
        aishe: meta.aishe || '',
        phone: meta.phone || '',
        degree: meta.degree || '',
        username: meta.username || '',
      });
      setAvatarPreview(prof?.avatar_url || meta.avatar_url || '');
      setLoading(false);
    };
    load();
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    toast.loading('Saving profile...');

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let avatarUrl = profile.avatar_url;

      // Upload new avatar if selected
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop();
        const path = `${user.id}/avatar.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('project-thumbnails')
          .upload(path, avatarFile, { upsert: true, contentType: avatarFile.type });

        if (upErr) throw new Error(`Avatar upload failed: ${upErr.message}`);

        const { data: urlData } = supabase.storage
          .from('project-thumbnails')
          .getPublicUrl(path);
        avatarUrl = urlData.publicUrl;
      }

      // Update profiles table
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({
          full_name: profile.full_name,
          bio: profile.bio,
          website: profile.website,
          avatar_url: avatarUrl,
        })
        .eq('id', user.id);

      if (updateErr) throw new Error(updateErr.message);

      toast.dismiss();
      toast.success('Profile updated!');
      setProfile(prev => ({ ...prev, avatar_url: avatarUrl }));
    } catch (err: any) {
      toast.dismiss();
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) return toast.error('Password must be at least 8 characters');
    if (pwForm.newPassword !== pwForm.confirm) return toast.error('Passwords do not match');

    setChangingPw(true);
    toast.loading('Updating password...');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: pwForm.newPassword });
      toast.dismiss();
      if (error) throw new Error(error.message);
      toast.success('Password updated!');
      setPwForm({ newPassword: '', confirm: '' });
    } catch (err: any) {
      toast.dismiss();
      toast.error(err.message || 'Failed to update password');
    } finally {
      setChangingPw(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="text-indigo-600 dark:text-indigo-400 hover:opacity-70 transition">
            <FaArrowLeft size={20} />
          </button>
          <h1 className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">Account Settings</h1>
        </div>

        {/* ── Avatar & Read-only Info ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 flex flex-col sm:flex-row items-center gap-6">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-indigo-100 dark:bg-indigo-900 border-4 border-indigo-300 dark:border-indigo-700">
              {avatarPreview ? (
                <Image src={avatarPreview} alt="Avatar" width={96} height={96} className="object-cover w-full h-full" unoptimized />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl text-indigo-400">
                  {profile.full_name?.[0]?.toUpperCase() || <FaUser />}
                </div>
              )}
            </div>
            <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-full cursor-pointer transition shadow-md">
              <FaCamera size={12} />
            </label>
            <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>

          {/* Read-only info */}
          <div className="flex-1 space-y-1 text-center sm:text-left">
            <p className="text-2xl font-bold text-gray-800 dark:text-white">{profile.full_name || 'No name set'}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center sm:justify-start gap-1.5">
              <FaEnvelope className="text-indigo-400" /> {profile.email}
            </p>
            {profile.username && (
              <p className="text-sm text-gray-500 dark:text-gray-400">@{profile.username}</p>
            )}
            <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mt-1 ${profile.role === 'institute' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'}`}>
              {profile.role === 'institute' ? '🏛️ Institute' : '🎓 Student'}
            </span>
          </div>
        </section>

        {/* ── Editable Profile ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-indigo-700 dark:text-indigo-300 mb-5 pb-2 border-b border-indigo-100 dark:border-indigo-900">
            Edit Profile
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  <FaUser className="inline mr-1 text-indigo-400" /> Full Name
                </label>
                <input
                  name="full_name" value={profile.full_name} onChange={handleChange}
                  placeholder="Your full name"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  <FaGlobe className="inline mr-1 text-indigo-400" /> Website / Portfolio
                </label>
                <input
                  name="website" type="url" value={profile.website} onChange={handleChange}
                  placeholder="https://yourportfolio.com"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">Bio</label>
              <textarea
                name="bio" value={profile.bio} onChange={handleChange} rows={3}
                placeholder="Tell others about yourself..."
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <button
              type="submit" disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors shadow-lg"
            >
              <FaSave /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* ── Read-only Academic Info ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-indigo-700 dark:text-indigo-300 mb-5 pb-2 border-b border-indigo-100 dark:border-indigo-900">
            Academic Info <span className="text-sm font-normal text-gray-400">(set at registration)</span>
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { icon: <FaUniversity />, label: 'AISHE Code', value: profile.aishe },
              { icon: <FaPhone />, label: 'Phone', value: profile.phone },
              { icon: <FaGraduationCap />, label: 'Degree', value: profile.degree },
              { icon: <FaIdCard />, label: 'Username', value: profile.username ? `@${profile.username}` : '' },
            ].map(({ icon, label, value }) => (
              <div key={label} className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 flex items-start gap-3">
                <span className="text-indigo-400 mt-0.5">{icon}</span>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                  <p className="font-semibold text-gray-800 dark:text-white">{value || '—'}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Change Password ── */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-indigo-700 dark:text-indigo-300 mb-5 pb-2 border-b border-indigo-100 dark:border-indigo-900">
            <FaShieldAlt className="inline mr-2 text-indigo-400" /> Change Password
          </h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">New Password</label>
                <input
                  type="password" value={pwForm.newPassword}
                  onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Min. 8 characters"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">Confirm Password</label>
                <input
                  type="password" value={pwForm.confirm}
                  onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))}
                  placeholder="Repeat new password"
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            {pwForm.newPassword && pwForm.confirm && pwForm.newPassword !== pwForm.confirm && (
              <p className="text-sm text-red-500">Passwords do not match</p>
            )}
            <button
              type="submit" disabled={changingPw}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors shadow-lg"
            >
              <FaShieldAlt /> {changingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>

      </div>
    </div>
  );
}